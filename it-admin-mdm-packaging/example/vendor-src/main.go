// 「他社が作ったアプリ」の代わりに使うダミー。会社の設定ファイルを読んで表示するだけ。
package main

import (
	"fmt"
	"os"
	"path/filepath"
	"runtime"
)

var version = "dev"

func configPath() string {
	if p := os.Getenv("VENDORVIEWER_CONFIG"); p != "" {
		return p
	}
	if runtime.GOOS == "windows" {
		return filepath.Join(os.Getenv("ProgramData"), "Vendor Viewer", "config.json")
	}
	return "/Library/Application Support/Vendor Viewer/config.json"
}

func main() {
	fmt.Println("Vendor Viewer", version, runtime.GOOS, runtime.GOARCH)
	data, err := os.ReadFile(configPath())
	if err != nil {
		fmt.Println("config: not found:", configPath())
		os.Exit(1)
	}
	fmt.Printf("config: %s\n%s", configPath(), data)
}
