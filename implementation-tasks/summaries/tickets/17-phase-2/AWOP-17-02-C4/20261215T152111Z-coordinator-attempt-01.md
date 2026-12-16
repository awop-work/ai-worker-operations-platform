# AWOP-17-02-C4 連携許可と初期解析の予約の確認

- Worker: coordinator
- Attempt: 手動確認 01
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-15T15:21:11Z

## 実行結果

GitHub連携と予約を新規作成・既存追加の両経路で確認し、固定契約の操作一覧を訂正した。 [担当者の検証記録](./20261215T151147Z-slot-2-attempt-02.md)

## 変更Path

登録、OAuthとブラウザー受付、移行、依存とAPI一覧、関連試験。

## 検証

模擬GitHubと専用PostgreSQLで旧登録の移行、権限回復、重複と競合、セッション失効を含む5試験を実行。固定版の17ファイルのSHA256と141操作のメソッド・パス・IDが一致。修正後のHTTPとGitHub連携試験も4件成功。

## Findings

初回の一覧にあった自動修正4操作の仮パスと応答の誤りを訂正し、実パスで501を検証した。連携失敗時にプロジェクトは増えず、同時登録で解析予約は1件に限られた。

## Follow-up

実際のGitHubログインや既存DBは使用していない。
