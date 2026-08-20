# IP-05 Local Runner

- 要件：[05 Local Runner](../../requirements/05-local-runner.md)
- 実装計画：[IP-05 Local Runner](../../implementation-plan.md#ip-05-local-runner)
- 標準工数：130人日

## チケット

| ID | チケット | 工数 | 依存 |
| --- | --- | ---: | --- |
| AWOP-05-01 | [macOS安全境界Spike](./tickets/AWOP-05-01.md) | 16 | なし |
| AWOP-05-02 | [Runner CLIとPairing](./tickets/AWOP-05-02.md) | 12 | IP-01、IP-02 |
| AWOP-05-03 | [KeychainとCredential lifecycle](./tickets/AWOP-05-03.md) | 10 | AWOP-05-02 |
| AWOP-05-04 | [LaunchAgentとRunner利用状態](./tickets/AWOP-05-04.md) | 8 | AWOP-05-03 |
| AWOP-05-05 | [Transport、Session、Heartbeat、実行枠](./tickets/AWOP-05-05.md) | 12 | AWOP-05-03、AWOP-05-04 |
| AWOP-05-06 | [Operation Journalと冪等受信](./tickets/AWOP-05-06.md) | 14 | AWOP-05-05 |
| AWOP-05-07 | [Repository BindingとWorktree](./tickets/AWOP-05-07.md) | 12 | AWOP-05-02、IP-02 |
| AWOP-05-08 | [process group、egress、資源制限](./tickets/AWOP-05-08.md) | 20 | AWOP-05-01、AWOP-05-07 |
| AWOP-05-09 | [Checkpoint、停止、再接続、照合](./tickets/AWOP-05-09.md) | 18 | AWOP-05-05、AWOP-05-06、AWOP-05-08 |
| AWOP-05-10 | [配布、署名、実macOS試験](./tickets/AWOP-05-10.md) | 8 | AWOP-05-03、AWOP-05-04、AWOP-05-09 |
| **合計** |  | **130** |  |

## 推奨順

1. AWOP-05-01で、対応macOS上の停止、ファイル隔離、通信制御が成立するか確認する。
2. AWOP-05-02の登録経路を作り、AWOP-05-03とAWOP-05-07を並行する。
3. AWOP-05-04とAWOP-05-05を実装し、Runnerの起動とControl Server通信を通す。
4. AWOP-05-06とAWOP-05-08を閉じてから、AWOP-05-09の切断復旧へ進む。
5. B-06を確定し、AWOP-05-10で配布物と実機試験を閉じる。

AWOP-05-01で必要な実行制限を確認できなかったmacOS環境では、Implementation TaskとRepository由来Commandを受領不可にする。制限を未検証のまま警告表示だけで通さない。

## 領域外

- Secret検査、隔離、伏字と関連画面はIP-09で扱う。IP-05はSecret Scanner用の実行枠とLocal Queueまでを担当する。
- Supervisor、Explore、Implementation、Verifier、Evaluator、Finalizerの役割実装はIP-04で扱う。
- Runner状態や解除手順の画面ComponentはIP-09で扱う。
- 複数領域をまたぐ障害注入と公開判定用E2EはIP-12で扱う。
