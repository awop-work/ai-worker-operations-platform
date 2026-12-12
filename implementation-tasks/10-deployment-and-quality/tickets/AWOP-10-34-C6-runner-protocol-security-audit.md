# AWOP-10-34-C6: Runner・Protocolのセキュリティリスク調査

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：requirements/02-project-access.md、requirements/05-local-runner.md、requirements/09-interface-and-artifacts.md、requirements/10-deployment-and-quality.mdの関連する既存契約
- 対応AC：調査報告のみ。機能実装のDONE判定は変更しない。
- 依存：なし
- 親チケット：AWOP-10-34

## 目的

利用者の追加依頼に基づきawop-runner / awop-protocolのセキュリティリスクを実コードで調査する。攻撃主体、必要権限、入力点、Trust boundary、実際の影響まで追い、仮説と確認済み問題を分ける。

## Write Scope

- `docs/audits/2026-10-02/AWOP-10-34-C6.md`

## 対象

- [x] Credential/Keychain/Journal/ログ、外部通信/redirect/HTTPS、Protocol入力サイズ/Identity/パーサ、Git/CLI/子Processの入力注入、Artifact/ファイルPath traversalとnative IPC境界を代表経路で調査する
- [x] 前回Report `research/audits/2026-10-02/AWOP-10-34-C3.md`を参照し、既存指摘の重複を避けて追加Evidenceを記録する
- [x] 既知の未実装Ticket、想定した権限内の操作、外部設定依存を欠陥と混同しない

## 対象外

- 製品Source/Test/依存/設定/DB/正式Ticket/Summaryの編集
- 外部サービス、実Credential、秘密値/Raw Logの読取、攻撃や負荷試験
- パッケージInstall、アプリ起動/停止、GitHub操作

## 受け入れ条件

- [x] 攻撃主体・前提・Trigger・入力から副作用までの具体的な経路・影響・相対Path/行を各指摘に記録する
- [x] 要件/既存Test/正式Ticketに照合し、重要度、最小修正候補、否定系検証方法を記録する
- [x] 防御コードと反例を確認し、到達性を証明できない候補は未検証へ分ける
- [x] 読んだ入口/境界、未調査領域、未実行検証を記録し、代表経路の調査を完了する
- [x] 自分のReportだけを変更し、秘密値・Raw Log・ローカル絶対Pathを含めない

## 検証

- [x] Read-onlyの実コード/要件/Test照合と制御フロー分析
- [x] 安全なinert入力の局所再現が必要なら一時領域だけを使う。未実行再現は明記する
- [x] Markdownの空白・参照・ID確認

## 実行制約

- 実行Repositoryはspec。読取は同じ親Directoryの通常Runtime Checkout。Worktreeは作らない。
- Expected snapshot: Runner c9a977ac94d2e1776174f72f74cce4126ceb6592 / Protocol 8b77771b9c94705b1474b14031d312f0714b24e6。変化時はReportに記録する。
- Runtime Rootは割当/attempt成果だけに使う。
- 外部接続許可はない。依存脆弱性DatabaseやRemote CIの照会は行わず未確認と記録する。
- 全Source/全経路の網羅は要求しない。重点境界の代表経路を入口から副作用まで追えばよい。
