# AWOP-05-10-R6-R1: 配布PRのCI Fixture修正

- 状態：DONE
- Group Branch：delivery/non-agent-changes-20261002
- 親：AWOP-05-10-R6
- 所有Repository：awop-runner
- 優先度：P1
- 依存：AWOP-05-10-R6（DONE）
- 見積もり：0.25人日

## 目的

既存Runner PR #44、Head b0ff403のCI失敗を同じPRで修正する。unsigned distributionのFixtureにassets/runner-icon.icnsがなくENOENTとなる。VM Worker boundaryはingressがDISABLEDとなった。現行配布入力とVM有効化の前提を確認する。

## Read Scope

- packaging/
- assets/
- src/runtime/
- tests/
- package.json
- .github/workflows/ci.yml

## Write Scope

- tests/integration/awop-05-10-c0-distribution-signing.test.ts
- tests/integration/awop-09-22-c3-d0-worker-boundary.test.ts
- tests/fixtures/

## 受け入れ条件

- [x] 配布Fixtureの失敗原因を特定し、VM境界の既存Gateと環境前提を確認して対象テストを成功させる
- [x] 署名・Keychain・VM Worker ingressの既存Gateを弱めず、skipせず対象2ファイルが成功
- [x] 既存型検査・test compile・差分確認が成功

## 制約

WorkerはGit操作・外部接続・署名・実HOME install・実サービス操作を行わない。新規テストや製品機能を追加しない。製品不具合が判明しWrite Scope外の修正が必要ならReportで直接原因と最小Scopeを報告。VMのDISABLEDを期待値へ変えるだけの修正は禁止。対象試験成功後に全体Testを繰り返さない。既存依存を使う。

## Evidence

Actions run 36969252947。macOS arm64、Integration tests 131 pass / 2 fail / 0 skip。

## Coordinator受入Evidence

配布Fixtureのicns不足を実差分で確認。対象2ファイルは4 pass / 0 fail / 0 skip、型検査とtest compileも成功。VMの過去CI失敗は再現せず、原因は未特定のまま記録する。既存VM Gateとskip条件は変更していない。別作業が同じアイコン補完を先にPR #44へ反映済み（6ca06b1）。最終HeadのCI run 36975853872は成功しており、同じ補完を重複Pushしない。局所Reportのpartialは過去原因の特定不足によるもので、現在のCI修正と既存Gate成功は確認済み。

## attempt 02の残作業

Coordinatorが既存PR #44の最新Head 6ca06b1とActions run 36975853872のCI全体成功を確認。現時点でVM失敗は再現しない。過去の原因特定を新たな完了Gateにせず、未特定として記録する。目的は今回のCI失敗修正と既存Gate成功であり、履歴の追加調査は不要。既に成功した4件と型検査を再実行せず、前attemptの成功Evidenceを引き継ぎ、既存アイコン補完差分を保持してcompleted Reportへ進める。新しいSource変更・新規Test・Git操作は禁止。
