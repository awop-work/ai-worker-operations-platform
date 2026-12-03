# AWOP-09-19-C11-D1 Rust Finalizer の Git 操作と Journal 互換

- Outcome: partial
- Worker: Coordinator
- Execution Repository: runner
- Updated At: 2026-11-25T06:35:15Z

## Runner に反映

固定契約で Finalizer のコマンドと結果を型へ変換し、従来と同じ結果 ID を生成する。従来のコマンドの JSON フィールド順序を保つ形で Journal に意図を保存し、再読込時にも保存したコマンドを digest と照合する。常駐の再送経路は現行セッションの既存結果を型と契約の両方で確認する。反映後の Runner でライブラリテスト235件、統合テスト2件、整形検査が通過した。

共通 CLI の改訂2の Worker 報告はコード追加と整形を確認済みだが、報告自体は試験未実施の partial だった。報告の受入は差し戻しとし、上記の結果は反映後の Coordinator 検証として記録する。

## 操作候補

一時 index で作った Git tree を固定基準から照合し、検証済みの tree だけを Commit する。親とブランチを前後で確認し、Git ref の更新は確認済みの親を条件にする。既存結果を探す場合は現在の Commit のメッセージ、親、ツリーを照合する。Push と Draft PR は専用 Worktree と登録済みの remote に結び、明示した Commit、ブランチ、リポジトリに限定する。

実 Git と使い捨ての bare remote で Commit と Push を確認した。内容変更、失効した実行許可、別リポジトリ、不一致の親、作成済みブランチへの再 Push は拒否された。Draft PR の作成と確認は provider stub を用いた。この組合せでライブラリテスト239件、統合テスト2件が通過した。候補パッチは `runner-finalizer-effects-candidate-20261125.patch`、SHA-256 は `93f1ddb530713553577633687dde2891f9be7e87ea05e0ecae4ea5f957097872`。

候補を正式起動で有効化するには、現在のセッションから対象 Worktree を発行できる実行ホストと、認証済み Finalizer claim、期限、Git／GitHub の process owner をつなぐ。実 Git の検証はリポジトリ内の著者設定を使用し、GPG 署名を要求する設定とグローバルの著者設定の継承は未対応。Control Plane や GitHub への実接続は未検証。
