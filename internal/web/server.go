package web

import (
	"context"
	"fmt"
	"html/template"
	"io/fs"
	"log"
	"net"
	"net/http"
	"net/url"
	"path"
	"regexp"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	webfs "github.com/tekia-hub/soodabuff/web"
)

const (
	waitlistRateLimit  = 6
	waitlistRateWindow = 10 * time.Minute
)

var emailRe = regexp.MustCompile(`^[a-z0-9.!#$%&'*+/=?^_` + "`" + `{|}~-]+@[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$`)

// Server holds the router, the templates and the database pool.
type Server struct {
	db      *pgxpool.Pool
	tmpl    *template.Template
	mux     *http.ServeMux
	limiter *rateLimiter
}

// HomeData is the view model of the landing page.
// Base is a URL prefix without trailing slash (empty when served at the root).
type HomeData struct {
	Title    string
	Base     string
	Waitlist WaitlistView
}

// WaitlistView is the view model of the waitlist form fragment.
type WaitlistView struct {
	Base      string
	Email     string
	Message   string
	Status    string
	CountText string
	Static    bool
}

// New loads the embedded templates and registers the routes.
func New(db *pgxpool.Pool) (*Server, error) {
	tmpl, err := template.ParseFS(webfs.Assets(), "templates/*.html", "templates/partials/*.html")
	if err != nil {
		return nil, fmt.Errorf("parse templates: %w", err)
	}

	s := &Server{
		db:      db,
		tmpl:    tmpl,
		mux:     http.NewServeMux(),
		limiter: newRateLimiter(),
	}
	if err := s.routes(); err != nil {
		return nil, err
	}
	return s, nil
}

// Handler returns the complete middleware chain.
func (s *Server) Handler() http.Handler {
	return withSecurityHeaders(withSameOrigin(s.mux))
}

func (s *Server) routes() error {
	staticFS, err := fs.Sub(webfs.Assets(), "static")
	if err != nil {
		return fmt.Errorf("static assets: %w", err)
	}
	files := http.StripPrefix("/static/", withStaticHeaders(http.FileServerFS(staticFS)))
	s.mux.Handle("GET /static/", files)

	s.mux.HandleFunc("GET /{$}", s.handleHome)
	s.mux.HandleFunc("POST /waitlist", s.handleWaitlist)
	s.mux.HandleFunc("GET /healthz", s.handleHealth)
	return nil
}

func (s *Server) handleHome(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 3*time.Second)
	defer cancel()

	count, err := s.waitlistCount(ctx)
	if err != nil {
		log.Printf("home: waitlist count: %v", err)
		http.Error(w, "خطای سرور", http.StatusInternalServerError)
		return
	}

	view := WaitlistView{CountText: countText(count)}
	switch r.URL.Query().Get("waitlist") {
	case "done":
		view.Message, view.Status = "ثبت شد! به‌زودی خبرهای خوبی می‌شنوی.", "ok"
	case "duplicate":
		view.Message, view.Status = "این ایمیل قبلاً ثبت شده بود.", "err"
	case "invalid":
		view.Message, view.Status = "لطفاً یک ایمیل معتبر وارد کن.", "err"
	case "error":
		view.Message, view.Status = "خطا در ثبت. لطفاً دوباره تلاش کن.", "err"
	}

	s.render(w, http.StatusOK, "home", HomeData{
		Title:    "سودا — تحلیل شفاف بازار",
		Waitlist: view,
	})
}

func (s *Server) handleWaitlist(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, 4096)
	if err := r.ParseForm(); err != nil {
		http.Error(w, "درخواست نامعتبر", http.StatusBadRequest)
		return
	}

	email := strings.ToLower(strings.TrimSpace(r.FormValue("email")))
	isHTMX := r.Header.Get("HX-Request") == "true"
	view := WaitlistView{Email: email}

	code := "done"
	switch {
	case !validEmail(email):
		code = "invalid"
		view.Message, view.Status = "لطفاً یک ایمیل معتبر وارد کن.", "err"
	case !s.limiter.allow(clientIP(r), waitlistRateLimit, waitlistRateWindow):
		code = "error"
		view.Message, view.Status = "تعداد تلاش‌ها زیاد بود. چند دقیقه دیگر دوباره امتحان کن.", "err"
	default:
		ctx, cancel := context.WithTimeout(r.Context(), 3*time.Second)
		inserted, err := s.waitlistInsert(ctx, email)
		cancel()
		switch {
		case err != nil:
			log.Printf("waitlist insert: %v", err)
			code = "error"
			view.Message, view.Status = "خطا در ثبت. لطفاً دوباره تلاش کن.", "err"
		case !inserted:
			code = "duplicate"
			view.Email = ""
			view.Message, view.Status = "این ایمیل قبلاً ثبت شده بود.", "err"
		default:
			view.Email = ""
			view.Message, view.Status = "ثبت شد! به‌زودی خبرهای خوبی می‌شنوی.", "ok"
		}
	}

	if !isHTMX {
		http.Redirect(w, r, "/?waitlist="+code+"#waitlist", http.StatusSeeOther)
		return
	}

	ctx, cancel := context.WithTimeout(r.Context(), 3*time.Second)
	defer cancel()
	count, err := s.waitlistCount(ctx)
	if err != nil {
		log.Printf("waitlist count: %v", err)
		http.Error(w, "خطای سرور", http.StatusInternalServerError)
		return
	}
	view.CountText = countText(count)
	s.render(w, http.StatusOK, "waitlist_form", view)
}

func (s *Server) handleHealth(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
	defer cancel()

	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	if err := s.db.Ping(ctx); err != nil {
		w.WriteHeader(http.StatusServiceUnavailable)
		_, _ = w.Write([]byte(`{"ok":false}`))
		return
	}
	_, _ = w.Write([]byte(`{"ok":true}`))
}

func (s *Server) waitlistCount(ctx context.Context) (int64, error) {
	var n int64
	err := s.db.QueryRow(ctx, `select count(*) from public.waitlist`).Scan(&n)
	return n, err
}

func (s *Server) waitlistInsert(ctx context.Context, email string) (bool, error) {
	tag, err := s.db.Exec(ctx,
		`insert into public.waitlist (email) values ($1) on conflict (email) do nothing`, email)
	if err != nil {
		return false, err
	}
	return tag.RowsAffected() == 1, nil
}

// Render writes one named template. Used by both the server and the static export.
func (s *Server) render(w http.ResponseWriter, status int, name string, data any) {
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	if err := s.tmpl.ExecuteTemplate(w, name, data); err != nil {
		log.Printf("render %s: %v", name, err)
	}
}

func validEmail(email string) bool {
	if len(email) == 0 || len(email) > 254 {
		return false
	}
	local, _, ok := strings.Cut(email, "@")
	if !ok || len(local) > 64 {
		return false
	}
	return emailRe.MatchString(email)
}

func countText(n int64) string {
	if n == 0 {
		return "هنوز کسی ثبت‌نام نکرده؛ اولین نفر باش!"
	}
	digits := strconv.FormatInt(n, 10)
	var b strings.Builder
	for i, r := range digits {
		if i > 0 && (len(digits)-i)%3 == 0 {
			b.WriteRune('٬')
		}
		if r >= '0' && r <= '9' {
			b.WriteRune('۰' + (r - '0'))
		} else {
			b.WriteRune(r)
		}
	}
	b.WriteString(" نفر تا حالا ثبت‌نام کرده‌اند")
	return b.String()
}

func clientIP(r *http.Request) string {
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		host = r.RemoteAddr
	}
	if ip := net.ParseIP(host); ip != nil && ip.IsLoopback() {
		if cf := strings.TrimSpace(r.Header.Get("CF-Connecting-IP")); cf != "" {
			return cf
		}
	}
	return host
}

func withSecurityHeaders(next http.Handler) http.Handler {
	const csp = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; " +
		"font-src 'self'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; " +
		"base-uri 'self'; object-src 'none'"

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		h := w.Header()
		h.Set("Content-Security-Policy", csp)
		h.Set("X-Content-Type-Options", "nosniff")
		h.Set("X-Frame-Options", "DENY")
		h.Set("Referrer-Policy", "strict-origin-when-cross-origin")
		h.Set("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
		next.ServeHTTP(w, r)
	})
}

func withSameOrigin(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.Method {
		case http.MethodGet, http.MethodHead, http.MethodOptions:
			next.ServeHTTP(w, r)
			return
		}
		if origin := r.Header.Get("Origin"); origin != "" {
			u, err := url.Parse(origin)
			if err != nil || !strings.EqualFold(u.Host, r.Host) {
				http.Error(w, "forbidden", http.StatusForbidden)
				return
			}
		}
		next.ServeHTTP(w, r)
	})
}

func withStaticHeaders(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch path.Ext(r.URL.Path) {
		case ".woff2":
			w.Header().Set("Content-Type", "font/woff2")
		case ".js":
			w.Header().Set("Content-Type", "text/javascript; charset=utf-8")
		case ".css":
			w.Header().Set("Content-Type", "text/css; charset=utf-8")
		case ".svg":
			w.Header().Set("Content-Type", "image/svg+xml")
		}
		if strings.HasPrefix(r.URL.Path, "vendor/") || strings.HasPrefix(r.URL.Path, "fonts/") {
			w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
		} else {
			w.Header().Set("Cache-Control", "public, max-age=300")
		}
		next.ServeHTTP(w, r)
	})
}

type rateLimiter struct {
	mu   sync.Mutex
	hits map[string][]time.Time
}

func newRateLimiter() *rateLimiter {
	return &rateLimiter{hits: make(map[string][]time.Time)}
}

func (l *rateLimiter) allow(key string, limit int, window time.Duration) bool {
	now := time.Now()
	l.mu.Lock()
	defer l.mu.Unlock()

	if len(l.hits) > 10000 {
		for k, v := range l.hits {
			if len(v) == 0 || now.Sub(v[len(v)-1]) > window {
				delete(l.hits, k)
			}
		}
	}

	kept := l.hits[key][:0]
	for _, t := range l.hits[key] {
		if now.Sub(t) < window {
			kept = append(kept, t)
		}
	}
	if len(kept) >= limit {
		l.hits[key] = kept
		return false
	}
	l.hits[key] = append(kept, now)
	return true
}
