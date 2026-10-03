# AWOP-10-34-C3: Runner・Protocolの潜在バグ調査

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：requirements/05-local-runner.md、requirements/06-task-assignment.md、requirements/09-interface-and-artifacts.md
- 対応AC：該当機能の既存要件。今回は調査報告の受入であり機能実装のDONE判定は変更しない。
- 依存：なし
- 親チケット：AWOP-10-34

## 目的

awop-runner / awop-protocolの現行ローカルSnapshotを広く調査し、利用者に影響する具体的な潜在バグを実コード、発生条件、最小再現、既存TestのEvidenceとともに報告する。

## Write Scope

- `docs/audits/2026-10-02/AWOP-10-34-C3.md`

## 対象

- [x] Pairing/Server URLとCredential/Session、Task受領・判断回答・Result、再試行・重複・再起動・Journal、Git/Process cleanup、Protocol parser/serializerのIdentity境界、配布物と実行Sourceの一致を調査する
- [x] 関係する要件・正式Ticketを確認し、既知の未完了機能を新規バグと混同しない
- [x] 確認された問題ごとに重要度、Repository相対Pathと行、具体的なTriggerと影響、根拠、最小の修正候補と検証方法を記録する

## 対象外

- 製品Source、Test、設定、依存定義、DB、正式Ticket、Summaryの編集
- 外部接続、GitHub操作、パッケージInstall、アプリ起動/停止、Credential読取
- Runtime Rootを仕様や製品状態の正本として使うこと

## 受け入れ条件

- [x] 調査したModule/経路と未調査領域をReportへ記録する
- [x] 推測だけの指摘をConfirmed findingsへ混ぜず、根拠がある問題だけを優先順に報告する。問題なしの場合も確認範囲を明示する
- [x] 各指摘に実コードのRepository相対Path・行、Trigger、利用者への影響、要件/Testとの対応を記載する
- [x] 安全な最小再現または制御フローによる根拠を記録し、未実行の検証や外部前提は未確認と明記する
- [x] 自身のReport以外を変更せず秘密値・Raw Log・ローカル絶対Pathを記録しない

## 検証

- [x] Read-onlyの実コードと既存Test・要件の照合
- [x] 固有の不具合に対する安全な既存Unit検証または明確な制御フロー分析
- [x] `git diff --check`

## 制約

- 実行Repositoryはspec。製品Sourceの読取先は仕様Repositoryと同じ親Directoryにある通常Checkoutのawop-runner / awop-protocol。Hostのspec根から兄弟Repositoryを解決し、独自Worktreeは作成しない。
- 調査開始時にBranch/HEADを確認する。Expected snapshot: Runner c9a977ac94d2e1776174f72f74cce4126ceb6592 / Protocol 8b77771b9c94705b1474b14031d312f0714b24e6。Snapshotが変わっていたらReportへ記録する。
- Read-only調査を基本とし、node_modulesにある既存Toolを利用する検証でもRepositoryへ生成物を書かない。既存Unitを実行できないときは具体的に未検証とする。
- main/developの最新化は別依頼で外部接続許可が未取得のためfetchしない。
- 最近のProtocol依存とPrisma Clientの不整合はローカルで更新済み。残るコード上の問題と環境問題を分ける。
- 既存Scope外の修正は行わず、Follow-up候補として報告する。
