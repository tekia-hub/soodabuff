package web

import (
	"embed"
	"io/fs"
)

// assets contains the HTML templates and the static files served by the Go binary.
//
//go:embed templates static
var assets embed.FS

// Assets returns the embedded templates and static files.
func Assets() fs.FS { return assets }
