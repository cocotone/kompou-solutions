use std::env;

fn message(name: &str) -> String {
    format!("Hello, {name}! (greet {}, {}-{})", env!("CARGO_PKG_VERSION"), env::consts::OS, env::consts::ARCH)
}

fn main() {
    match env::args().nth(1).as_deref() {
        Some("--version") => println!("greet {}", env!("CARGO_PKG_VERSION")),
        name => println!("{}", message(name.unwrap_or("kompou"))),
    }
}

#[cfg(test)]
mod tests {
    #[test]
    fn greets_by_name() {
        assert!(super::message("Mac").starts_with("Hello, Mac!"));
    }
}
