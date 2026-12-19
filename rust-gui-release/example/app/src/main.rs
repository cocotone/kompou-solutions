#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use eframe::egui;

struct Palette {
    color: [f32; 3],
}

fn hex(c: [f32; 3]) -> String {
    let [r, g, b] = c.map(|v| (v * 255.0).round() as u8);
    format!("#{r:02X}{g:02X}{b:02X}")
}

impl eframe::App for Palette {
    fn ui(&mut self, ui: &mut egui::Ui, _frame: &mut eframe::Frame) {
        egui::CentralPanel::default().show(ui, |ui| {
            ui.heading("Palette");
            ui.color_edit_button_rgb(&mut self.color);
            ui.monospace(hex(self.color));
        });
    }
}

fn main() -> eframe::Result {
    // 画面を出さずに起動だけを確かめるための引数
    if std::env::args().any(|a| a == "--version") {
        println!("palette {}", env!("CARGO_PKG_VERSION"));
        return Ok(());
    }
    eframe::run_native(
        "Palette",
        eframe::NativeOptions::default(),
        Box::new(|_| Ok(Box::new(Palette { color: [0.14, 0.39, 0.92] }))),
    )
}

#[cfg(test)]
mod tests {
    #[test]
    fn formats_hex() {
        assert_eq!(super::hex([1.0, 0.0, 0.5]), "#FF0080");
    }
}
