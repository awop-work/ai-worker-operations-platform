# AWOP-09-21-C13-D0: 仕様意図判定の根拠をRunner会話契約へ載せる

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/07-conflict-and-gates.md` §10.1、§10.6
- 対応AC：AWOP-09-21-C13の構造化根拠配送
- 親：AWOP-09-21-C13
- 依存：AWOP-09-21-C0
- 所有Repository：`awop-protocol`

## 目的

Runnerが判定した仕様変更、独立した食い違い、意図不明の根拠と提案を、既存の認証済み会話配送でControl Planeへ渡せる公開契約にする。

## Write Scope

- `runner-api/runner-protocol-contract.ts`
- `runner-api/index.ts`
- `tests/runner-protocol-contract.test.ts`

## 対象

- [x] C13の判定種別、対象Request／Contract／Map Version、比較根拠、提案を型付きResultで表す
- [x] 既存のProject・Request・Actor・Operation・冪等キーと相関させ、質問と回答の操作を保持する
- [x] 不足・矛盾した根拠、Version不整合、余分な秘密候補をParserで拒否する

## 対象外

- Control Planeの保存・Human Gate作成、Runnerの判断ロジック、GitHub公開

## 受け入れ条件

- [x] 仕様変更と独立競合を構造化された異なる判定として往復でき、両者の根拠と提案を欠落させない
- [x] 意図不明はRequesterへの質問へ戻せ、根拠不足から競合確定を作れない
- [x] 既存のC0会話結果を壊さず、Project・Request・Version・冪等キーの不正な組合せを拒否する

## 検証

- [x] 正常系と欠落・Version違い・余分な値のParser Test
- [x] Typecheck、Build、`git diff --check`

## Coordinator Review（readiness）

C0はDONE。C13 attempt-02のRunner局所Decision Sinkには構造化根拠があるが、C0の公開wireにはそれを運ぶfieldがない。Protocol Group Branchはcleanで、C13のRunner差分とWrite Scopeが重ならない。公開・依存pin更新は親AWOP-09-21の引渡し時に扱い、このTicketではローカル契約とTestを先行する。

## Coordinator Review（attempt-01）

Workerは構造化Review Payload、厳格なParser、質問／回答Resultとの相関、82件のProtocol Testを追加し、Typecheck・Build・`git diff --check`は成功した。受入前に二点を修正する。`SPECIFICATION_INTENT_REVIEW`はResultの根拠であり、Control PlaneからRunnerへ送るCommandとして受理しないこと。既存Contractは比較対象の別Contractであり、会話Identityの`contractVersionNumber`とその`existingContract.contractVersion`を同値必須にしないこと。比較対象のVersionはEvidence内で独立に保持し、現在のRequest／Contractとの相関を適切に検証する。

## Coordinator Review（attempt-02）

Command ParserがReview操作を拒否し、質問／回答CommandへのReview Resultのみ受けることを確認した。比較対象Contract版は会話Identityと独立し、現Request Versionとの不一致を拒否する正常・否定Fixtureがある。Protocol Test 83/83、Typecheck、配布Dry Run、差分Checkは成功。Control Planeの受信・永続化は後続D1で確認する。
