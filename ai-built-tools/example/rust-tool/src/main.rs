use std::{env, fs, io, path::Path};

fn count(path: &Path) -> io::Result<usize> {
    if path.is_dir() {
        return fs::read_dir(path)?.map(|e| count(&e?.path())).sum();
    }
    Ok(fs::read_to_string(path).map(|s| s.matches("TODO").count()).unwrap_or(0))
}

fn main() -> io::Result<()> {
    let target = env::args().nth(1).unwrap_or_else(|| ".".into());
    if target == "--version" {
        println!("todo-count {}", env!("CARGO_PKG_VERSION"));
        return Ok(());
    }
    println!("{} TODO(s)", count(Path::new(&target))?);
    Ok(())
}
