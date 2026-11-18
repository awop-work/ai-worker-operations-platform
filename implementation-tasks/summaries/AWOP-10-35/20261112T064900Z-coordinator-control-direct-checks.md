# Control Planeの直接判定

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 局所変更済み
- Execution Repository: control-plane

## 実行結果

FinalizerのProject照合、取消しの保存件数確認、Baseline Proposalの照合で、検査失敗の例外を作って直後に捕まえる処理を直接判定へ整理した。Project境界と送信前の拒否、DB競合時の分類、後続処理の順序を維持する。

## 変更Path

- `src/control-server/runner-transport/finalizer-runner-transport.ts`
- `src/control-server/persistence/cancel-terminal-application-repository.ts`
- `src/control-server/analysis/baseline-map-draft.ts`
- 対応するUnit Test 2ファイル

## 検証

- 製品・テストのTypeScript検査、対象ファイルのLint: 成功。
- 関連するUnit Test 56件、追加テストを含む再実行41件: 成功、skipなし。
- 異なるProjectと偽造されたContextの送信前拒否、想定外の取消し保存件数での停止を追加確認した。
- 独立レビューで具体的な動作不具合は見つからなかった。指摘された境界テストを追加した。
- 別のModule Boundary Testは、隔離環境にコンパイル成果物がなく初回実行に失敗した。成果物生成後に8件すべて成功した。
- 対象ファイルと検証コピーの一致、`git diff --check`: 成功。
- 実DBのRollback検証は最終段階で行う。
