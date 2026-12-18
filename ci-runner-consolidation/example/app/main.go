// relay は、1 種類の runner で両 OS 向けに作れることを示すためのサンプル CLI。
package main

import (
	"fmt"
	"runtime"
)

var version = "dev"

func main() { fmt.Printf("relay %s %s/%s\n", version, runtime.GOOS, runtime.GOARCH) }
