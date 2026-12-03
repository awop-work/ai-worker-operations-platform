# Control Planeの現行本番ビルド

- Worker: coordinator
- Outcome: local production build passed; formal acceptance pending
- Execution Repository: control-plane、protocol
- Updated At: 2026-11-17T07:37:38Z

## 検証結果

- 現行入力と一致する隔離コピーで、Node.js 24.22.1を使用して既存の `build:web:compiled` を実行した。Next.jsのコンパイル、TypeScript検査、ページ生成、ルート生成が成功した。
- 現行Control Planeのsrc、prisma、tests、scripts、.githubと隔離コピーはビルド後も一致し、対象入力の結合SHA-256は `1a4445035f767db19b0a831f81900516ff687d39a78a495ffa8fb1c2781375e2`。packageとTypeScript、Next設定も一致した。Protocolのテスト用コピーは既存の現行照合結果 `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce` に対応する。
- ビルドにはCIと同じローカルのAPP_BASE_URLを使い、認証情報や外部サービスを使用していない。隔離環境の上位に別のlockfileがあるため、Next.jsはworkspace rootの推定警告を出した。ビルドキャッシュも使用していない。

## 留保

- これはローカルの本番ビルドであり、Hosted CI、配布物、全テスト、正式受入の成功を示すものではない。
