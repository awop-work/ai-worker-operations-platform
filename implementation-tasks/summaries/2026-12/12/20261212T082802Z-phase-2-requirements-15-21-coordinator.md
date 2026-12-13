# 第2フェーズの確認事項 ⑮〜㉑

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-12T08:28:02Z

## 実行結果

[確認事項①〜⑭](./20261212T081146Z-phase-2-requirements-01-14-coordinator.md)に続く、利用者との確認記録。番号は会話中の確認事項を示す。㉒・㉓の公開条件と日程は今回の検討から外した。

- ⑮ 顧客がProjectを削除できなかった場合、運営に対応を申請できる。運営は削除依頼と実際の状態を確認し、必要なデータを直接修復して対応する。顧客のProjectに上位Roleを設ける必要はない。緊急時の復旧と通常のProject削除権限を区別する。
- ⑯ Apple Silicon Mac上のLinux devコンテナ向けにRunnerのARM64版とAMD64版を作成する。今回の動作テストはARM64版だけを対象とし、AMD64版は未検証と明記する。
- ⑰ GitHub AppにOrganization権限とリポジトリのAdministration権限を要求しない。組織の非公開リポジトリを初めて連携する本人には、引き続き対象リポジトリの管理権限が必要。
- ⑱ 本番の定期バックアップに失敗したら、運営宛てのメールとAWOP管理画面の両方で知らせる。Stagingと本番でS3バケットとバックアップ用暗号鍵をそれぞれ分ける。
- ⑲ WebとControl Planeの配布はCIが担当する。検証したファイル一式と実際にインストールした内容の一致を確認する。
- ⑳ 検証環境で実測してから、性能の合否を決める数値を確定する。第15章の負荷対策に沿い、解析集中時のTask受領・他Projectの作業開始、Runnerの生存確認・キャンセル・結果受領、大きな構成マップの表示を優先する。操作ごとに応答・待ち時間、処理失敗、転送量、CPU・メモリ使用量を測る案とした。
- ㉑ 専門分野に絞った追加評価はドラフトの保留項目として扱う。運営が顧客のコードを個別に再評価したり、顧客のTaskに介入したりする工程は設けない。⑪の分析データだけでは、合格後に判明した見落としの件数は分からない。

## 変更Path

- implementation-tasks/summaries/2026-12/12/20261212T082802Z-phase-2-requirements-15-21-coordinator.md

## 検証

- `rg`、`nl` で第2・10・15章、検討ドラフトの該当箇所を確認した。`shasum -a 256` で目次・検討ドラフト・第15章の内容が[レビュー時](./20261212T065750Z-phase-2-system-requirements-crosscheck-coordinator.md)と同一であることを確認した。要件本文・実装の変更、実サービスや実機での動作検証は行っていない。
- GitHubの公開仕様で、[利用者の権限照会](https://docs.github.com/en/rest/collaborators/collaborators#get-repository-permissions-for-a-user)にはMetadataの読み取り、[非公開ブランチの確認](https://docs.github.com/en/rest/branches/branches#get-a-branch)にはContentsの読み取りが必要と確認した。[Appの導入条件](https://docs.github.com/en/apps/using-github-apps/installing-a-github-app-from-a-third-party#requirements-to-install-a-github-app)には組織による制限もある。

## Findings

- ⑮の申請後も、Projectの削除とS3の削除台帳への記録の両方を確認してから完了を知らせる（`requirements/15-second-release.md` 464〜466行）。保留中の通常利用の範囲については合意していない。
- ⑰は`requirements-phase-2-draft.md` 27〜29行で仮置きとされていた方針。⑯は配布物の作成対象と動作テストの対象を分ける。⑲のCI記録の詳細や⑳の測定値は未確定。

## Follow-up

- 要件の改訂時には、利用者が確認した内容と、引き続き設計・実測で決める事項を分けて反映する。
