// makefat は、CPU ごとの Mach-O ファイルを 1 つのユニバーサルバイナリにまとめる。
// lipo は macOS にしかないため、Linux や Windows の CI でも使えるように用意した。
//
//	go run makefat.go <出力> <Mach-O>...
package main

import (
	"bytes"
	"debug/macho"
	"encoding/binary"
	"fmt"
	"os"
)

const align = 14 // 2^14 = 16 KiB。arm64 のページサイズ

func run(out string, inputs []string) error {
	var header, body bytes.Buffer
	offset := uint32(1 << align)
	put := func(v ...uint32) { binary.Write(&header, binary.BigEndian, v) }
	put(macho.MagicFat, uint32(len(inputs)))
	for _, name := range inputs {
		data, err := os.ReadFile(name)
		if err != nil {
			return err
		}
		f, err := macho.NewFile(bytes.NewReader(data))
		if err != nil {
			return fmt.Errorf("%s: %w", name, err)
		}
		put(uint32(f.Cpu), f.SubCpu, offset, uint32(len(data)), align)
		body.Write(data)
		padded := (len(data) + 1<<align - 1) >> align << align
		body.Write(make([]byte, padded-len(data)))
		offset += uint32(padded)
	}
	header.Write(make([]byte, 1<<align-header.Len()))
	return os.WriteFile(out, append(header.Bytes(), body.Bytes()...), 0o755)
}

func main() {
	if len(os.Args) < 3 {
		fmt.Fprintln(os.Stderr, "usage: makefat <output> <mach-o>...")
		os.Exit(2)
	}
	if err := run(os.Args[1], os.Args[2:]); err != nil {
		fmt.Fprintln(os.Stderr, "makefat:", err)
		os.Exit(1)
	}
}
