# AWOP-04-13-V0: Task作成からDONEまでの通常経路検証準備

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：`requirements/12-acceptance-scenarios.md` AC-02、AC-03、AC-08、AC-16、AC-19
- 対応AC：AC-02、AC-03、AC-08、AC-16、AC-19
- 親チケット：AWOP-04-13
- 依存：なし
- 所有Repository：`ai-worker-operations-platform`

## 目的

通常Checkoutの現在Snapshotを対象に既存の結合Test／Fixtureを確認し、通常のTask作成からDONEまでを実DB・実Runner process・隔離Gitで検証する最小の受入試験を具体化する。

## Write Scope

- `docs/dev/task-workflow-continuity-validation-20261008.md`

## 対象

- [x] `../awop-control-plane/tests` とpackage／tsconfig、`../awop-runner/tests` の実process Fixture、既存Demo／AC-02のTestを読み取る
- [x] 通常Production Composition／public Routeを通過するものと直接serviceやMockだけのものを区別する
- [x] 新しい結合試験の正確なPath／既存Fixture／最小Compile設定／DBプロファイル／終了条件を提示する
- [x] 外部サービスに接続しない、安全な既存の非DB対象Testを一度だけ実行できる場合は実行し、失敗・未実行を正確に報告する

## 対象外

- 製品Source・Test・既存差分・Ticket・Summary編集、DB reset／Migration、外部接続、実ユーザーData、Build／依存の全体再生成

## 受け入れ条件

- [x] Request作成／承認→Task生成→明示受領→実Runner process→検証結果→Integration／Baseline→DONEを一連で検査する既存Testの有無と不足を示す
- [x] happy pathとExplore／Evaluator失敗／Scope再承認／Blocker／Timeout／Retryの最小検証ケースを現行Contractに紐付ける
- [x] 専用DB・local remote・synthetic providerを使うLocal E2Eと実Codex／Claude／GitHub／画面の未実施受入を区別する

## 検証

- [x] Testの実起点・注入境界・assertionの読み取り確認、実行した局所結果の確認、文書差分チェック

## 実装メモ

短い調査で直ちにReportする。追加の模擬正本・Task JSON・全文ログを作らない。安全な非DB検証以外を今attemptで実行する必要はない。
