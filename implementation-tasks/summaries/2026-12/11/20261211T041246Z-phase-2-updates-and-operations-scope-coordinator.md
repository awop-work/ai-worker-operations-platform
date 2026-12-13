# 第2リリースのMac更新通知と運用要望の照合

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-11T04:12:46Z

## 実行結果

Mac版Runnerは新版をmacOSの通知で知らせ、アプリで利用者が「更新する」を押したときに更新する。通知を閉じた場合も、手動でアプリを開けば更新できる。改善提案の採用後は、契約の承認、Supervisorの計画提案、Control Serverによる検証とTask作成の順で進むことを第15章に明記した。

## 変更Path

- `requirements-phase-2-draft.md`
- `requirements/15-second-release.md`
- `requirements-draft.md`

## 検証

第1リリースのRunner更新・契約承認・復元要件と、現行の業務ライブラリ、Web・Control Planeの環境別の配布通知先を照合した。要件3文書のローカル参照301件と行末空白を検査し、`git diff --check` が通った。

## Findings

Control PlaneのProject Access、Repository Map、Workflowは独立したライブラリになっている。WebとControl PlaneはStaging用のdevelopと本番用のmainで、それぞれopsへ配布を通知する。12月10日の記録ではStagingは配布まで成功し、本番は対象判定まで確認できた。[分離の決定](../../../../decisions/0009-control-plane-crate-ownership.md)と配布結果は要件ドラフトに記載した。

## Follow-up

Stagingの認証変更は、現在の入口とAWOPへのログインを区別してドラフトに記載した。S3を使った復元試験を第2リリースのいつ実施するか、既存の分離・移管に加えて何を対象とするかは、要件の検討事項に残した。
