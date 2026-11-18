# CIの容量不足時処理の確認

- Worker: coordinator
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-17T03:09:38Z

## 実施結果

- 既存のDB準備Actionは、PostgreSQLが起動せずログに容量不足がある場合、所有者のフィルターなしで未使用匿名Docker volumeの一括削除を呼び出す。対象ActionのSHA-256は `bcac15520f87a5f70c9daf598bd47dae871f6154ba151810e3ea8c194b288673`。この分岐は現在のCI差分より前から存在する。
- Dockerを呼び出さない偽物に置き換えた隔離環境で、容量不足の応答から該当分岐を再現した。実際に記録された引数は `volume prune -f` で、所有範囲の指定はなかった。本物のDocker操作やvolume削除は行っていない。
- ローカルのDocker CLIヘルプでは、`--all` がない場合でも未使用匿名volumeが対象とされる。実際に別作業のvolumeが削除された事実は確認していない。
- 初回の隔離再現は偽プログラムのモジュール形式が不適合で開始できず、修正後に上記の分岐を確認した。確認用TypeScriptは型検査を通過した。

## 残る作業

- この既存処理と今回の要求・変更範囲の関係を評価し、必要な対応を判断する。
