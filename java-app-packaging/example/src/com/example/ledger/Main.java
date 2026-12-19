package com.example.ledger;

import java.util.List;

/** Java アプリの代わりに使うサンプル。 */
public final class Main {
    record Entry(String item, int yen) {}

    public static void main(String[] args) {
        var entries = List.of(new Entry("Paper", 1200), new Entry("Ink", 3400));
        System.out.printf("Ledger 1.0.0 (Java %s, %s %s)%n",
            System.getProperty("java.version"), System.getProperty("os.name"), System.getProperty("os.arch"));
        entries.forEach(e -> System.out.printf("  %-6s %6d%n", e.item(), e.yen()));
        System.out.printf("  %-6s %6d%n", "Total", entries.stream().mapToInt(Entry::yen).sum());
    }
}
