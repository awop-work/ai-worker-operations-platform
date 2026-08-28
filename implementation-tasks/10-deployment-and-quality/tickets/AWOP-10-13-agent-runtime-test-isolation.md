# AWOP-10-13: Agent Runtime隔離Test修正

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：`requirements/10-deployment-and-quality.md` 18.2の開発運用補助
- 対応AC：該当なし（開発用Coordination Test）
- 依存：なし

## 目的

Agent起動LifecycleのTestが稼働中Coordinatorの`implementation-tasks/runtime`を削除せず、専用の一時Runtimeだけで安全に検証できるようにする。

## 対象

- [x] LauncherとCoordinatorが、既定値を維持したままTest用Runtime Rootを環境変数で差し替えられるようにする
- [x] `agent-terminal-launcher` Testが一時ディレクトリを使い、Repositoryの`implementation-tasks/runtime`を読み書き・削除しないようにする
- [x] fake WezTermによるstart/status/stopの検証と、Test終了後の一時Runtime cleanupを維持する
- [x] Runtime Rootの既定動作とTest隔離方法を開発手順へ記録する

## 対象外

- ProductionのCoordination Protocol、Task状態、Lock方式、Worker割当の変更
- 実稼働`implementation-tasks/runtime`の削除、移動、初期化
- WezTerm、Agent CLI、外部Service、依存Packageの追加
- ProductのWorkflow、Database、Artifact、File Size検査の変更

## 受け入れ条件

- [x] 通常実行ではRuntime保存先が従来どおりRepositoryの`implementation-tasks/runtime`である
- [x] Agent起動Lifecycle Testは専用一時Runtimeだけを初期化・削除し、実Runtimeへ変更を加えない
- [x] LauncherとCoordinatorの両方が同じTest用Runtime Rootを参照し、start/status/stopが成功する
- [x] 実稼働Coordinatorを起動した状態で`npm run check`が協調Runtime破壊なしに完走する
- [x] Runtime隔離の設定、既定値、Test結果がSummaryへ記録される

## 検証

- [x] `node --test tests/unit/agent-terminal-launcher.test.mjs`
- [x] Agent Runtime隔離のUnit TestまたはLifecycle Test
- [x] 実稼働Coordinator状態を保持した`npm run check`
- [x] `implementation-tasks/runtime`の状態がTest前後で維持されることの確認
- [x] `git diff --check`

## 実装メモ

Runtime Rootの差し替えはTest隔離のための環境境界に限定し、未設定時の既定値を変えない。Testは`mkdtemp`等で作った一時Directoryを使い、Repository相対の`implementation-tasks/runtime`をcleanup対象にしない。既存の協調状態を停止・削除して検証を通す回避策は採用しない。

## Coordinator Review

`AWOP_RUNTIME_ROOT`の既定値・Override、Launcher/Coordinator間の環境継承、fake WezTermのstart/status/stop、実稼働Runtime保持を差分と実行結果で確認した。`node --test tests/unit/agent-terminal-launcher.test.mjs`は5件成功し、実稼働Coordinator状態を保持した`APP_BASE_URL=http://127.0.0.1:3000 npm run check`も完走した。`git diff --check`も成功したため受入とする。
