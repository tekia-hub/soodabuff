package web

import (
	"bytes"
	"fmt"
	"html/template"
	"io/fs"
	"os"
	"path/filepath"
	"strings"

	webfs "github.com/tekia-hub/soodabuff/web"
)

// ExportStatic renders the landing page to outDir/index.html and copies the
// static assets to outDir/static. base is a URL prefix such as "/soodabuff"
// (empty when the site is served from the root). The waitlist form is replaced
// by a note because there is no server or database on static hosting.
func ExportStatic(outDir, base string) error {
	basePath := strings.TrimRight(strings.TrimSpace(base), "/")
	if basePath != "" && !strings.HasPrefix(basePath, "/") {
		basePath = "/" + basePath
	}

	tmpl, err := template.ParseFS(webfs.Assets(), "templates/*.html", "templates/partials/*.html")
	if err != nil {
		return fmt.Errorf("parse templates: %w", err)
	}

	var buf bytes.Buffer
	data := HomeData{
		Title:    "سودا — تحلیل شفاف بازار",
		Base:     basePath,
		Waitlist: WaitlistView{Base: basePath, Static: true},
	}
	if err := tmpl.ExecuteTemplate(&buf, "home", data); err != nil {
		return fmt.Errorf("render home: %w", err)
	}

	if err := os.RemoveAll(outDir); err != nil {
		return fmt.Errorf("clean output: %w", err)
	}
	if err := os.MkdirAll(filepath.Join(outDir, "static"), 0o755); err != nil {
		return fmt.Errorf("create output: %w", err)
	}
	if err := os.WriteFile(filepath.Join(outDir, "index.html"), buf.Bytes(), 0o644); err != nil {
		return fmt.Errorf("write index.html: %w", err)
	}

	err = fs.WalkDir(webfs.Assets(), "static", func(p string, d fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		rel := strings.TrimPrefix(p, "static")
		rel = strings.TrimPrefix(rel, "/")
		dst := filepath.Join(outDir, "static", filepath.FromSlash(rel))
		if d.IsDir() {
			return os.MkdirAll(dst, 0o755)
		}
		body, err := fs.ReadFile(webfs.Assets(), p)
		if err != nil {
			return err
		}
		return os.WriteFile(dst, body, 0o644)
	})
	if err != nil {
		return fmt.Errorf("copy static assets: %w", err)
	}
	return nil
}
