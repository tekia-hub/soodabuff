// Command sooda-export writes the static landing page for GitHub Pages.
package main

import (
	"flag"
	"log"

	"github.com/tekia-hub/soodabuff/internal/web"
)

func main() {
	out := flag.String("out", "dist", "output directory")
	base := flag.String("base", "", `URL prefix, for example "/soodabuff" (empty for the root)`)
	flag.Parse()

	if err := web.ExportStatic(*out, *base); err != nil {
		log.Fatalf("export: %v", err)
	}
}
