# Organizationの非公開リポジトリを連携できる人

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-10T15:32:48Z

## 実行結果

[前回の引き継ぎ](./20261210T152340Z-phase-2-github-auth-coordinator.md)で未決だった初回連携の権限が確定した。新規Projectの作成時も既存Projectへの追加時も、GitHub Appが対象リポジトリへのアクセスを許可され、操作する本人がそのリポジトリの管理権限を持つことを確認する。既存Projectへの追加には同じ本人のProject Admin権限も必要となる。連携後の通常のTask受領は担当者が行える。

## 変更Path

- `requirements/15-second-release.md`
- `requirements-phase-2-draft.md`

## 検証

GitHub側の閲覧権限のみ、AWOP側のMember権限のみ、Appの対象外という三つの拒否例と、両方の管理権限を持つ利用者による成功例を照合した。要件目次・第15章・検討稿の相対リンクの参照先と見出しを確認した。今回は要件確認のため、GitHub連携とStagingでの実行試験は未実施。

## Findings

第1リリースではリポジトリの所属先は一つのProjectに限られる。登録先の選択は、構成マップを閲覧できる参加者の範囲にも影響する。第2リリースでマップからソース本文を開く方式は検討中。

## Follow-up

RunnerがPush・ドラフトPR作成に用いる権限を確認する。Stagingの復旧試験では、同じTaskの再開、作業状態不一致による待機、切断中のキャンセルをそれぞれ判定する。
