# Map承認修正後のWebテスト

- Worker: coordinator
- Outcome: tests passed; acceptance pending
- Execution Repository: web、protocol
- Updated At: 2026-11-17T05:13:00Z

## 実施結果

- C9修正を反映した現行Webと現行Protocolを隔離コピーし、Node.js 24.22.3で既存のNodeNextとBundler／JSXの2設定を使ってテストを収集・実行した。
- root 15ファイル140件、nested 53ファイル701件が成功し、fail／skip／cancel／todoは0だった。差し戻し項目の不足による送信前拒否も含む。
- 実行前後に現行と隔離コピーのWeb入力を照合し、結合SHA-256 `8e2d1ebfdc111b6580d6d03f75668dfde08578f54fdd203f5efe80ee0c831172` が一致した。Protocolは `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce` で一致した。

## 留保

- Nodeのテスト結果であり、実ブラウザのfocus・hydrationやHosted CIを証明しない。型検査、Lint、Buildと正式受入は別に確認する。
