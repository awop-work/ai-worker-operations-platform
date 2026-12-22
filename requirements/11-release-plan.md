# 第2リリースの公開条件

[要件定義目次](README.md)

## 公開の判定

```mermaid
flowchart TB
    RC["公開候補を準備"] --> CORE["機能・権限・配布物の確認"]
    RC --> OFF["StagingでMac版Runnerを再接続"]
    RC --> BACK["Stagingで削除前の世代をS3から復元"]
    CORE --> CHECK{"必要な条件をすべて満たすか"}
    OFF --> CHECK
    BACK --> CHECK
    CHECK -->|はい| READY["公開可能"]
    CHECK -->|いいえ| HOLD["公開保留・不足した条件を再確認"]
```

## 19. 第2リリースの公開条件 <!-- awop-requirement-id: REQ-11-19 -->

### 19.1 提供する機能

[第2リリースの要件](./17-second-release.md)では、受領したTaskでの継続的な開発と、Mac上のLinux devコンテナでのRunner実行を扱う。次の一連の操作を[受け入れシナリオ](./12-acceptance-scenarios.md)で確かめる。

| 利用場面 | 確認する結果 |
| --- | --- |
| 依頼と受領 | 依頼者がMarkdownの内容を確認して契約を承認する。調査が必要なら結果を実装チケットに反映し、担当者が選んだRunnerで実行できる。 |
| 開発の継続 | 同じTaskで[未確認の条件と不足する根拠](./12-acceptance-scenarios.md#ac-26-自動修正と担当者の再指示)を引き継ぎ、[影響を受けない検査の合格結果](./12-acceptance-scenarios.md#ac-13-finalizer)を再利用しても、今回の変更に対してすべての条件を評価できる。 |
| 改善 | 管理者は手戻りの原因と[評価の見逃しや誤った差し戻し](./12-acceptance-scenarios.md#ac-32-改善解析と提案の採用)を確認し、顧客の改善TaskとAWOPへの報告を使い分けられる。 |
| 実行環境 | Mac版アプリが入っていないApple Silicon MacでARM64版Runnerをコンテナ内に登録し、許可したTaskの結果をWebで確認できる。 |
| 連携と構成 | GitHub Appによる連携、担当者本人によるGit操作、選択したPR提出先への統合、基準ブランチの構成マップの更新をそれぞれ確認できる。 |

### 19.2 Stagingでの通信断と復旧

Stagingで通常起動したMacのRunnerが、通信断で停止した一般Taskを安全に再開できることを確認してから公開する。検証では、実行中に通信を切り、同じRunnerを再接続する。RunnerがCheckpoint・作業ツリー・操作履歴を照合し、同じTaskを新しいSessionとExecutionで再開したことを、切断前後の記録で確認する。[AC-08 Runner切断](./12-acceptance-scenarios.md#ac-08-runner切断)

通常起動したMac版Runnerで一般Taskを受領し、結果がWebの同じTaskに届くことを確認する。通信断の試験では、最後のHeartbeatから30秒後のオフライン表示と、Leaseを60秒間更新できないRunnerの停止開始を区別する。

| 再接続時の条件 | 期待結果 |
| --- | --- |
| 停止と作業状態の一致を確認できた | TaskとRunnerのIDを保ち、SessionとExecutionのIDを更新する。古い実行結果ではTaskを進めない。 |
| Checkpointと作業ツリーが一致しない | 待機を維持し、Webに確認・復旧手順を表示する。 |
| 切断中に中止された | 旧Executionを整理して再開しない。 |

### 19.3 S3からの復元

第2リリースの公開前に、運用者はStagingの通常の手動復元試験に次のケースを含める。

1. データと添付ファイルのある検証用Projectを2件用意し、同じ世代のバックアップを実際のS3に保存する。
2. 一方のProjectを削除する。削除完了後、次のバックアップを取る前に、元のDBから切り離した環境で手順1の世代をS3から復元する。
3. 残したProjectのデータと添付ファイルは読み出せ、削除したProjectのデータと添付ファイルは復元されていないことを確認する。

最新の削除台帳が取得できない場合や削除が未確定の場合は復元を止める。復元したProjectでも旧実行の結果を拒否する。[バックアップと復元](./10-deployment-and-quality.md#189-定期バックアップと復元)・[AC-17](./12-acceptance-scenarios.md#ac-17-backup復元後の旧実行拒否)

### 19.4 提供目標と検証の範囲

| 項目 | 判定 |
| --- | --- |
| ドラフトPR作成直後の通信断 | [成功結果の再送](./09-interface-and-artifacts.md#157-pushとドラフトpr作成)をStagingで確認する。この試験の未完了だけで公開は止めない。 |
| 多言語の静的解析 | [13言語](./08-maps.md#1313-多言語の静的解析)を提供目標とする。一部が未対応でも公開できる。 |
| devコンテナ版 | ARM64版とAMD64版を作成する。動作検証はApple Silicon Mac上のARM64版に限り、AMD64版には未検証と明記する。Windowsの検証範囲と時期はMacでの検証後に決める。 |
| 専門性 | Codex CLIとClaude Codeで調査・実装・評価を実行し、Database、Security、Architecture、Impact、API、Testingの6分野を適用する。[将来の全分野](./14-post-first-release.md#専門性の適用範囲)は対象外とする。 |
| 負荷 | [実測する項目](./10-deployment-and-quality.md#1810-システム全体の負荷対策)を記録する。数値基準と本番の上限は[決定事項](./13-decisions.md)に従う。 |

### 19.5 Feature FreezeとRelease Readiness

公開候補の対象機能、配布物、マイグレーション、復旧手順を固定し、検証した内容と実際に配布する内容を照合する。19.2と19.3の両方に合格し、次の条件を満たしたことを確認してから公開する。

- [共通の安全確認](./12-acceptance-scenarios.md#201-共通の安全確認)を実施し、Project間の権限越境、二重実行、停止前の結果の受理、データ消失、検証していない変更の統合を防げる。
- [配布物の検証とログアウト](./10-deployment-and-quality.md#187-配布物の検証とログアウト)の条件を満たし、未検証の配布物を有効にしない。
- [本番環境の実行上限と安全処理](./10-deployment-and-quality.md#186-project公平な負荷境界とproduction判定)の判断を終え、復元後の再認証と旧実行の拒否を確認する。
- 公開候補、検証環境、結果、判定に用いた記録を対応付ける。障害時に書き込みを停止し、復旧手順と再開条件を確認できる。
