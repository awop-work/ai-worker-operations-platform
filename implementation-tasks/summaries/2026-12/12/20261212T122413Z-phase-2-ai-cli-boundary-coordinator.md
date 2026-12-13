# 第2フェーズの要件レビュー② 対話からの受領とRunnerの役割

- Worker `coordinator`
- Attempt 手動記録（20261212T122413Z）
- Outcome `completed`（受領と判断待ちの要件照合）
- Execution Repository `spec`
- Updated At 2026-12-12T12:24:13Z

## 実行結果

[前回の確認](./20261212T121029Z-phase-2-correction-limit-and-cli-receipt-coordinator.md)の②を整理した。本人が対象を特定して引き受ける意思を明示する。追加の最終確認は必須としない。AI CLIを独立したレイヤーとみなして切断時の方針を尋ねたのは誤りだった。

## 変更Path

- この記録のみ。要件本文は未変更。

## 検証

- [システム構成](../../../../requirements/01-overview.md#L100)、[手動受領](../../../../requirements/06-task-assignment.md#L41)、[AC-02](../../../../requirements/12-acceptance-scenarios.md#L21)、[AWOP-09-22](../../../09-interface-and-artifacts/tickets/AWOP-09-22-cli-coordinator-task-receipt.md#L12)を[第2リリース](../../../../requirements/17-second-release.md#次に着手するチケットの提案)と[ドラフトの対話例](../../../../archive/requirements/requirements-phase-2-draft.md#L396)に照らした。実機での対話は未検証。

## Findings

- Codex CLIとClaude Codeは本人が指示を出す対話にも、Local Runnerが管理する作業にも使う。本人の指示をRunnerがControl Serverへ送り、Control Serverが受領条件を確認して確定する。現行は本人に割当済みのTaskが対象。第2リリースでは候補の照会と未割当Taskの自己割当・受領を加える。
- [現行の判断待ち](../../../../requirements/04-workflow.md#L116)は、本人の判断が得られないとき、その判断が必要な作業に適用する。[自動修正の上限後の指示](../../../../archive/requirements/requirements-phase-2-draft.md#L179)と[書き込み範囲の拡大承認](../../../../requirements/17-second-release.md#契約内で変更対象を追加する場合)はWebで行える。受領した対話の継続をこれらの操作の前提にしない。

## Follow-up

- 要件を統合するときは、[依頼の作成](../../../../requirements/03-request-contract.md#L70)や[候補の照会](../../../../requirements/17-second-release.md#次に着手するチケットの提案)と、[RunnerがTaskの実行用にAI CLIを起動する条件](../../../../requirements/09-interface-and-artifacts.md#L154)の適用範囲を明記する。Runnerの受領コマンドの成功だけでは、本人が指示した対話に結果が返ることを確認できない。
