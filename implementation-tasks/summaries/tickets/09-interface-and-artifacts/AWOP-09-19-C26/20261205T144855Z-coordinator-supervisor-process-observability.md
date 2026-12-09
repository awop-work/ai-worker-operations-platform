# AWOP-09-19-C26 任意のSupervisorの停止観測

- Worker: Coordinator
- Attempt: macOSの子孫追跡とCodex実行時の候補を照合
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-05T14:48:55Z

## 実行結果

macOSの `kqueue EVFILT_PROC` は試験用の直接の子のforkと終了を通知した。子孫を追跡する `NOTE_TRACK` の登録はカーネルが `ENOTSUP` を返した。Mac SDKのヘッダーにも、この追跡はサポートされず、`NOTE_FORK` の通知から子PIDを取得できないと記載されている。

実際のCodex CLIは、子プロセス作成を制限してもバージョン表示と `exec --help` が成功した。実行結果を得る試験では、許可したループバックだけに接続でき、ユーザーディレクトリの内容を読み取れないことを対照実験で確認した。基準実行でCLIがユーザー設定領域のrulesを読み取れず、合成応答サーバーへの要求は0件だった。この試験からSupervisor本体に制限を適用できるとは判断していない。

## 変更Path

- Supervisor本体、設定、署名済みアプリの変更なし。

## 検証

- macOSで合成プロセスを起動し、forkなしと一度だけforkした条件で `NOTE_FORK` と `NOTE_EXIT` を照合した。子孫の追跡を追加すると登録時点で拒否された。
- 実Codex CLIを用いた `--version` と `exec --help` は、通常と制限下で終了コードと出力が一致した。外部AIサービスへの接続や、実ユーザーの認証情報の使用は行っていない。
- スナップショットGitと同梱TypeScript解析器の起動制限は、別のWorker作業で受け入れた。回帰試験は固定GitとBundleの構成を通る実プロセスで停止を確認している。同梱Nodeの通常解析結果との比較は別の実機試験に記録した。[Workerの検証](20261205T130124Z-slot-1-attempt-14.md) [実バイナリの比較](20261205T123822Z-coordinator-macos-process-limit-observation.md)

## Follow-up

- 実際のSupervisorの提案生成と取消を、認証情報とユーザー設定を試験条件から分離できるサポート済みの環境で検証する。macOSの子孫追跡を前提にしない。
