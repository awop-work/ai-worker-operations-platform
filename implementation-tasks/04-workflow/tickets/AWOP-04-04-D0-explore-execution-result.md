# AWOP-04-04-D0: Explore ExecutionとResult Contract

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.3〜7.4、`requirements/13-decisions.md` A-17
- 対応AC：AC-16
- 親チケット：AWOP-04-04
- 依存：AWOP-04-02、AWOP-04-03、AWOP-03-05

## 目的

Explore Taskを独立したClaim／Executionと読み取り専用実行契約、構造化Resultで表現する。

## 対象

- [ ] Explore Task種別、Claim、Execution、状態履歴を実装する
- [ ] 調査対象、読み取り範囲、期待Evidenceを実行契約へ固定する
- [ ] 事実、仮説、未確認事項、Evidenceを区別するResult Schemaを定義する
- [ ] 読み取り範囲、書き込み候補、依存関係をResultへ含める

## 対象外

- Supervisor受理後のDONE判定
- Code変更、Commit、Push

## 受け入れ条件

- [ ] Explore Taskが独立ClaimとExecutionを持つ
- [ ] 調査限界をEvidence付きで表現できる
- [ ] Explore実行契約から書込みを要求しない

## 検証

- [ ] Explore Contract Unit Test
- [ ] Workflow Integration Test
