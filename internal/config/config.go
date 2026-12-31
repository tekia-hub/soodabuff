package config

import (
	"bufio"
	"os"
	"strings"
)

// Config holds the runtime settings of the server.
type Config struct {
	Addr            string
	DatabaseURL     string
	SupabaseURL     string
	SupabaseAnonKey string
}

// Load reads the environment and, when present, the local .env file.
// Existing environment variables win over .env values.
func Load() Config {
	loadDotEnv(".env")

	addr := env("ADDR", "")
	if addr == "" {
		if port := env("PORT", ""); port != "" {
			addr = ":" + strings.TrimPrefix(port, ":")
		} else {
			addr = ":8080"
		}
	}

	return Config{
		Addr:            addr,
		DatabaseURL:     env("DATABASE_URL", ""),
		SupabaseURL:     env("SUPABASE_URL", ""),
		SupabaseAnonKey: env("SUPABASE_ANON_KEY", ""),
	}
}

func env(key, fallback string) string {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		return v
	}
	return fallback
}

func loadDotEnv(path string) {
	f, err := os.Open(path)
	if err != nil {
		return
	}
	defer f.Close()

	scanner := bufio.NewScanner(f)
	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		key, value, ok := strings.Cut(line, "=")
		if !ok {
			continue
		}
		key = strings.TrimSpace(key)
		value = strings.Trim(strings.TrimSpace(value), `"'`)
		if key == "" {
			continue
		}
		if _, exists := os.LookupEnv(key); !exists {
			_ = os.Setenv(key, value)
		}
	}
}
