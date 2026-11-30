# Control Plane Rust のローカル配布物

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`
- Updated At: 2026-11-26T08:47:20Z

## 実行結果

仕様意図の質問配送、増分 Map の計算と証跡照合、安全キューの残件判定を含む同一ソースから、macOS arm64 と Linux amd64 のローカル検証用アーカイブを作成した。固定 Protocol は `529b0604741e1a0a2aecc2216fad9d601eb772d6`。

## 変更Path

- なし。アーカイブと Manifest は共通基盤の内部成果物。

## 検証

- Rust 1.99.1 で両方の Release ビルドが成功。各アーカイブの84ファイルと SHA-256 を照合した。
- 展開した各アーカイブで、隔離 PostgreSQL の Prisma migration 79本と照合した。ローカルプレビュー起動後と保守モード中の Health 200、正常停止を両方で確認した。
- HTTP 操作一覧は両方で一致。97件中84件はプレビューで実装済み、13件は部分対応。同じソースの既定の Rust テスト135件が成功。

## Findings

- この配布物は増分適用の DB 保存を追加する前のソース。macOS と Linux で同じ機能範囲を確認した。
- Staging 用サービス、CI、昇格経路の切替は C1〜C9 の残る条件の確認後に扱う。

## Follow-up

- C10 の正式候補は、後続の移植を含む一つのソースから再度作成し、配布と切戻しを確認する。
