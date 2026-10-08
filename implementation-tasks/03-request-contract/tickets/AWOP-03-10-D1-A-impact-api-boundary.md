# AWOP-03-10-D1-A: 手動影響確認APIの認証境界

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 対応要件：AWOP-03-10
- 対応AC：該当なし
- 依存：AWOP-03-10-D0

## 目的

手動影響確認の単一POST APIを、既存の本人Request認証・CSRF境界に接続する。

## Write Scope

- `src/app/api/projects/[projectId]/requests/[requestId]/impact-analysis/`
- `tests/api/request-impact-analysis.test.ts`

## 受け入れ条件

- [x] 初回の空オブジェクトと同一Operationキーの再取得を受け付け、既存Request所有者・CSRF・Restore Generationを検証して読取専用Serviceへ渡す。
- [x] 受付202、結果200、失敗200の安全なDTOを返し、不正入力・他者・越境・CSRF欠落を拒否する。
- [x] Request、Contract、Task、Mapの更新をAPIから呼び出さず、API否定系を検証する。

## 検証

- [x] 関連API Test、型検査、Lint、差分検査。

## 実装メモ

ServiceとProduction構成はD1が所有する。この子は新規RouteとAPI Testだけを変更する。
