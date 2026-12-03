# AWOP-10-35 実行Summary

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: runner、control-plane
- Updated At: 2026-11-02T08:07:40Z

## 実行結果

Runner CLIで、以前発行された案内を別操作へ再投入して内部情報を表示できる回帰と、外部エラーを内部エラーと誤分類する問題を修正した。現在の操作で生成された案内だけを表示対象とし、依存先の失敗は安全に扱う。

Control Planeでは、偽装されたErrorのcauseをHTTP認証失敗や競合として誤分類する回帰を修正した。従来の直接codeによる分類は維持した。

## 変更Path

- runner: `src/runtime/runner-task-read-defaults.ts`、`runner-task-command-defaults.ts`、`runner-task-watch.ts`、`runner-cli-bridge.ts`、`cli-task-coordinator.ts`、関連テストと統合テスト用の判定。
- control-plane: `src/control-server/runner-transport/request-cli-conversation.ts`、`src/app/api/runner/v1/conversation/route-support.ts`、関連テスト。

## 検証

- Runnerは修正前に偽装、文面変更、getter、過去のエラー再投入を個別に再現し、修正後の型検査・テスト用ビルド・関連53件が成功した。IPCテストはローカルソケットのため制限外で実行した。
- Control Planeは偽装causeの誤分類を修正前に再現し、修正後の型検査・Lint・関連20件が成功した。両リポジトリの`git diff --check`が成功した。
- 実DB、実ブラウザ、全リポジトリの最終統合検証は未実行。

## Findings

- 読み取り専用レビューは、注入されたJournalが過去のCoordinatorエラーを再送すると元の分類が伝播し得る点を指摘した。通常の永続Journalは読取・書込エラーを標準Errorに変換し、製品Sourceから当該分類関数を外部利用していない。元のコードでも再送エラーの分類は伝播しており、今回の回帰とは区別する。要求違反かどうかの正式評価は未実施。
- 残る独自エラー生成・複雑な判定と、正式受入は未完了。

## Follow-up

- Journalの指摘の正式評価を行う。
- 残るリファクタリングを進め、最終状態の必要な検証・受入を行う。
