class Yesgpt < Formula
  desc "Bilingual terminal chatbot parody with an infinite sense of agreement"
  homepage "https://github.com/J1mmyHuang/yesgpt"
  url "https://github.com/J1mmyHuang/yesgpt/archive/dbbcb0b045f41e18fdc90a8431cb7f11d90e97c1f705b864e8848d23601173e0.tar.gz"
  version "1.0.0"
  sha256 "a88c933d70398e907eaa75b32a8b271e43903fe13dbfb0bd585b320185d9b7ea"
  license "AGPL-3.0-or-later"

  depends_on "node@24"

  def install
    libexec.install "cli", "src", "package.json"
    (bin/"yesgpt").write <<~SH
      #!/bin/sh
      exec "#{Formula["node@24"].opt_bin}/node" "#{libexec}/cli/yesgpt.mjs" "$@"
    SH
    bin.install_symlink "yesgpt" => "unlimited-tokens"
  end

  test do
    assert_match version.to_s, shell_output("#{bin}/yesgpt --version")
    assert_match "fifteen minutes", shell_output("#{bin}/unlimited-tokens 'Meetings save time.'")
  end
end
