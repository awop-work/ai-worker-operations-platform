# 11 公開ベータ計画

- 対応要件：[11 公開ベータ計画](../../requirements/11-release-plan.md)
- 実装計画：[IP-11](../../implementation-plan.md)
- 標準工数：25人日

## チケット

| ID | チケット | 人日 | 主な依存 |
| --- | --- | ---: | --- |
| AWOP-11-01 | [Release CandidateとFeature Freeze](./tickets/AWOP-11-01-release-candidate.md) | 4 | AWOP-01〜AWOP-10 |
| AWOP-11-02 | [Demo RepositoryとProject再生成](./tickets/AWOP-11-02-demo-reset.md) | 4 | AWOP-08、AWOP-09 |
| AWOP-11-02-C0 | [Demo Projectの認証済み読取503を解消](./tickets/AWOP-11-02-C0-project-read-503.md) | 2（11-02に含む） | AWOP-08、AWOP-09、11-02の固定Demo入力 |
| AWOP-11-02-C1 | [固定Demo Sourceのローカル製品初期解析](./tickets/AWOP-11-02-C1-local-demo-initial-analysis.md) | 2（11-02に含む） | AWOP-11-02-C0、固定Demo Source、専用Test DB |
| AWOP-11-02-R1 | [Project読取回帰Testの型検査登録](./tickets/AWOP-11-02-R1-c0-test-typecheck.md) | 0.5（11-02のPR前修正） | AWOP-11-02-C0／C1 |
| AWOP-11-02-R2 | [DEMO作成境界と固定Source受入の整合](./tickets/AWOP-11-02-R2-demo-creation-and-acceptance.md) | 1（レビュー修正） | AWOP-11-02-C0、固定Demo Source、専用Test DB |
| AWOP-11-03 | [Release Runbook一式](./tickets/AWOP-11-03-release-runbooks.md) | 5 | AWOP-10-09 |
| AWOP-11-04 | [新規macOS利用者のRehearsal](./tickets/AWOP-11-04-new-user-rehearsal.md) | 4 | AWOP-05、AWOP-09 |
| AWOP-11-05 | [Demo三回連続とEvidence](./tickets/AWOP-11-05-demo-evidence.md) | 4 | AWOP-12、AWOP-11-02 |
| AWOP-11-06 | [Blocker修正と再Release手順](./tickets/AWOP-11-06-rerelease.md) | 4 | AWOP-11-01、AWOP-12 |
| **合計** |  | **25** |  |

## 推奨順

AWOP-11-02と03は基準機能の完成前から準備できる。AWOP-11-03は既存手順のRelease順への整理だけを先行し、AWOP-10-09完了後に第三者再現と演習を確認する。Feature FreezeでAWOP-11-01を固定し、Rehearsal、Demo、必要な再Releaseの順で進める。

## 領域外

- 19.3の追加機能
- 基準機能を黙ってDemo専用実装へ置き換えること
- Deploy、Restore、Rollbackの技術実装
