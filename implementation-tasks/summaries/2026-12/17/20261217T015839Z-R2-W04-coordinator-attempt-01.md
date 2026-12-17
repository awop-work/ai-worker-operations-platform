# R2-W04の結合確認と引き継ぎ

- Worker: `coordinator`
- Attempt: 手動記録／R2-W04 01
- Outcome: `completed`
- Execution Repository: `spec`
- Updated At: 2026-12-17T02:26:53Z

## 実行結果

[R2-W04](../../../EXECUTION_ORDER.md#r2-w04)の通常作業13件について、各チケットの受け入れ条件と検証記録を照合した。以下の5件はPR作成後に対象コミットと各作業ツリーの差分がないことを確認した。

- [awop-protocol #32](https://github.com/awop-work/awop-protocol/pull/32)　`88ab57d222dc` → `main`
- [awop-workflow #7](https://github.com/awop-work/awop-workflow/pull/7)　`3b44563da373` → `main`
- [awop-runner #84](https://github.com/awop-work/awop-runner/pull/84)　`e3e0945090ee` → `main`
- [awop-web #70](https://github.com/awop-work/awop-web/pull/70)　`666a4b4e224b` → `develop`
- [awop-control-plane #204](https://github.com/awop-work/awop-control-plane/pull/204)　`9dd244de8cbb` → `develop`

## 変更Path

- `17-phase-2/tickets/`、`EXECUTION_ORDER.md`、`PHASE_2.md`、`TRACEABILITY.md`、`summaries/`（いずれも `implementation-tasks/` 配下）

## 検証

| 操作 | 検証した経路と結果 |
| --- | --- |
| 申請・承認と専門分野の記録 | ProtocolのRustとTypeScriptで承認の141例、工程とCLIと分野の42通り、併用・旧形式・不正入力を照合した。WebとRunnerの公開定義を再生成した。 |
| チケットの受領 | Workflowの差分をControl Planeの隔離コピーに組み込み、専用DBとHTTP試験で再送後も実行IDと元の投入時刻を保持し、予約や実行が増えないことを確認した。 |
| プロジェクトの削除 | 専用PostgreSQLと模擬台帳を使い、削除保留中の閲覧と更新拒否、管理者交代、同時再試行、応答消失を確認した。削除5件と受領・再接続などの5件が成功した。 |
| Webからの操作 | マージ済みProtocol `05b79a0` と模擬APIを使用した。チケット詳細から調査と実装を往復し、本人メニューからRunner設定・手順と管理画面を開いた。改善提案の採否や権限を失った場合を検証。型検査・通常試験・UI試験773件とビルドに合格。lintは警告14件、エラー0件。 |
| Runnerの登録・並列検査 | マージ済みProtocol `05b79a0` と合成データを使用した。MacとLinux ARM64のCLIで、本人の保存値と再読込を確認した。Linuxは模擬HTTPSで登録から実行許可までを確認した。重い作業の2件目を拒否しても生存確認と検査は進んだ。Macでは検査数を1〜4件に変えて並列数を確認。検査に失敗した場合や権限を失った場合は送信しなかった。 |
| 工程別の実行制限 | Macで模擬HTTPSと隔離試験を実行。Linux ARM64は通常起動と共通の工程定義で、外部通信を切った3コンテナを使用した。調査・検証・通信拒否・転送拒否・取消し・期限切れ・許可失効の7条件で試験結果と終了コードを照合した。 |
| 修正の繰り返し | 通常の実行処理、履歴、返送に模擬結果を渡し、途中合格、修正3回の上限、本人の再指示、送信失敗後の再送を確認した。 |

## Findings

- [Runnerの配布用の版](../../../17-phase-2/tickets/AWOP-17-10-C4.md)が共通契約の固定版と一致せず、Mac用の照合試験が失敗した。生成と検証に使う定数を揃え、Rustのワークスペース全体で通常試験が通った。
- [プロジェクトの削除保留](../../../17-phase-2/tickets/AWOP-17-03-C3.md)を確認するために加えたロックに合わせて、同時送信の試験で2つの接続が何を待っているかを調べるようにした。専用DBで修正前の失敗を再現し、修正後は同時送信を含む5件が通った。製品のロックと保存件数の判定は維持した。

- Linux向けの共通テストがMac専用の補助関数を参照していた。補助関数を共通化し、Linuxの `cargo check --tests` と `cargo test` で確認した。検査、実行、成果物、CLIの対象試験は一部重複する。
- 受領試験だけで使っていた工程の起動構成を通常用と共通にした。工程ごとに専用の読み取り専用ファイルを渡す。登録領域を別マウントにすると起動できないことも確認した。

## Follow-up

- [受領のサーバー接続](../../../17-phase-2/tickets/AWOP-17-09-C4.md)、[コンテナの常駐受領](../../../17-phase-2/tickets/AWOP-17-08-C5.md)、[専門分野を受け取る側](../../../17-phase-2/tickets/AWOP-17-13-C5.md)で、取り込み済みの依存版に合わせて再確認する。
- 調査結果の反映、改善提案の保存と配送、実際の認証・配布物、[Stagingのログインと失効](../../../17-phase-2/tickets/AWOP-17-22-C4.md)は各後続チケットで扱う。今回のPRではマージ、配布、本番操作を行っていない。
