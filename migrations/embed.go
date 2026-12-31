package migrations

import "embed"

// FS holds the numbered SQL migrations applied by the server at startup.
//
//go:embed *.sql
var FS embed.FS
