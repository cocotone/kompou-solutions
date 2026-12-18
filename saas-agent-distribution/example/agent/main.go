// 監視エージェントの代わりに使うダミー。設定を読み、ログに書くだけで、通信はしない。
package main

import (
	"encoding/json"
	"flag"
	"fmt"
	"log"
	"os"
	"time"
)

var version = "dev"

type config struct {
	TenantID string `json:"tenantId"`
	Endpoint string `json:"endpoint"`
}

func load(path string) (config, error) {
	var c config
	data, err := os.ReadFile(path)
	if err != nil {
		return c, err
	}
	if err := json.Unmarshal(data, &c); err != nil {
		return c, err
	}
	if c.TenantID == "" || c.Endpoint == "" {
		return c, fmt.Errorf("%s: tenantId と endpoint が必要", path)
	}
	return c, nil
}

// work は stop が閉じられるまで動き続ける。本物のエージェントの処理はここに入る。
func work(c config, stop <-chan struct{}) {
	for {
		log.Printf("tenant=%s endpoint=%s (dummy: 送信しない)", c.TenantID, c.Endpoint)
		select {
		case <-stop:
			return
		case <-time.After(time.Minute):
		}
	}
}

func main() {
	path := flag.String("config", defaultConfig(), "設定ファイル")
	check := flag.Bool("check", false, "設定を読んで接続先を表示し、終了する")
	flag.Parse()
	c, err := load(*path)
	if err != nil {
		log.Fatal(err)
	}
	if *check {
		fmt.Printf("agent %s tenant=%s endpoint=%s\n", version, c.TenantID, c.Endpoint)
		return
	}
	run(c)
}
