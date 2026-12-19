// slugify は、文字列を URL 向けの形に直す小さなツール。
package main

import (
	"fmt"
	"os"
	"regexp"
	"strings"
)

var version = "dev"

var separators = regexp.MustCompile(`[^a-z0-9]+`)

func slugify(s string) string {
	return strings.Trim(separators.ReplaceAllString(strings.ToLower(s), "-"), "-")
}

func main() {
	if len(os.Args) == 2 && os.Args[1] == "--version" {
		fmt.Println("slugify", version)
		return
	}
	fmt.Println(slugify(strings.Join(os.Args[1:], " ")))
}
