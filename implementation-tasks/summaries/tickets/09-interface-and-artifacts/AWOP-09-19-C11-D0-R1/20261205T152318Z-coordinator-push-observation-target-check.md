# AWOP-09-19-C11-D0-R1 Push照合の観測先コミット

- Worker: Coordinator
- Attempt: 予定したコミットと観測したリモートの先端が異なる入力を照合
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-12-05T15:23:18Z

## 実行結果

新しいFinalizer復旧契約をコンパイル済みRustライブラリで試した。予定したPush先、命令のコミット、報告した対象コミットを一致させ、観測したリモートの先端だけを別の有効なコミットにした場合でも、現行の復旧パーサーは受理した。Push完了として記録するには、観測した先端そのものが予定したコミットと一致しなければならない。

## 変更Path

- Coordinatorによる製品ソースの変更なし。

## 検証

- `finalizer.rs` のWorker報告時点の版で `parse_runner_finalizer_recovery_observation_for_command` を呼んだ。先端が一致する対照は受理された。先端だけ異なる入力も受理されたため、観測不一致を再現した。通常の配送パーサーは今回の修正対象に含めない。[契約の実装記録](20261205T151718Z-slot-1-attempt-01.md)
- 既存の固定Git依存と同じ指定を一時Cargoプロジェクトで使い、ローカルのProtocol作業ツリーにpatchしてオフラインで解決できることを確認した。対象Repositoryの依存指定とlockfileは変更していない。

## Findings

- Coordinatorは通信契約の受入を保留した。Jevの再試行理由は、上記の実行結果を追加した再評価で実装不具合だった。結果を通知した現Sessionと、操作が完了したという証拠は別に扱う。

## Follow-up

- 復旧観測の先端SHAと命令のPush対象SHAを一致させる。異なる有効なSHAを拒否する試験を追加し、その結果を確認してからControl PlaneとRunnerに接続する。
