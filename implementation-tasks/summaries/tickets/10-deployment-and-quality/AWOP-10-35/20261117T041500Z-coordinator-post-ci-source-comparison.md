# CI修正前後の検証入力比較

- Worker: coordinator
- Outcome: source comparison completed; acceptance pending
- Execution Repository: control-plane、protocol
- Updated At: 2026-11-17T04:15:00Z

## 比較結果

- CI安全修正を反映した現行Control Planeと、直前のCritical DB 107件およびC15単体26件を実行した隔離コピーを比較した。今回変更したDB起動Actionと今回追加した単体テストの2パスを除くsrc、prisma、tests、scripts、.githubは、パスと内容の結合SHA-256が両方とも `c661576e80b4e01ac66dfb9756dec467da89c94f4452be0084c7054e4bc1fced` で一致した。
- package.json、tsconfig.json、tsconfig.control-plane-tests.jsonも両方で一致した。Protocolのcommon、browser-api、runner-apiの結合SHA-256も両方で `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce` で一致した。
- これは入力差分の照合であり、CI安全修正後にCritical DB全体を再実行したことや、Hosted CIが成功したことを意味しない。変更したAction自体の偽Dockerテストとテスト収集確認は別のSummaryに記録した。
