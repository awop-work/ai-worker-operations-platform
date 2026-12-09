# G1 性能比較の計測条件

- Worker: `coordinator`
- Attempt: 保存済みVPS計測とCIの試験範囲の照合
- Outcome: `partial`
- Execution Repository: `spec`、`control-plane`
- Updated At: 2026-12-08T00:56:01Z

## 実行結果

既存の隔離VPS試験を、ヘルスAPIの遅延、1プロセスのCPU時間・RSS、停止時間の同条件比較として採用した。旧 `c19e46d` とRust `f72d5ef1` を同じVPS、隔離PostgreSQL、同じループバック接続で順番に測定した記録がある。

## 変更Path

- specの `docs/migrations/rust/compatibility-matrix.md`

## 検証

- 既存VPSの計測手順と結果を照合した。各版10回のウォームアップ後にヘルスAPIを60回直列に呼び、Linuxのプロセス統計を同じ方法で読んだ。停止時間は対象プロセスの停止処理を測った。[隔離VPSの計測記録](../../2026-11/29/20261129T175545Z-vps-g1-g2-rehearsal.md)
- Queue待ちは以前の各12件の観測を採用した。入力とPostgreSQLは共通で、Rustはデバッグビルドをプロセス内、旧TSはJitiで通常ハンドラーへ渡した。[Queue待ちの計測記録](../../tickets/10-deployment-and-quality/AWOP-10-08-C0/20261207T045226Z-coordinator-queue-claim-comparison.md)
- GitHub Actionsの既存3件を読み取り、通常CIの成功ステップの構成を照合した。#171の `check` は依存準備と通常検査を持ち、#180・#181ではRust結果の確認が主処理になった。Rustジョブには固定Runnerの取得・ビルドと合成初期解析が増えた。旧Critical database gatesは全3件で実行されている。[PR #171のCI](https://github.com/awop-work/awop-control-plane/actions/runs/46038243430) [PR #180のCI](https://github.com/awop-work/awop-control-plane/actions/runs/47832248446) [PR #181のCI](https://github.com/awop-work/awop-control-plane/actions/runs/47860273221)

## Follow-up

- 配布時と同じHTTP経路を通すQueue待ち、および実行機・試験範囲・キャッシュ条件を揃えたCI時間は未比較。今回、Stagingの変更や新規CI実行は行っていない。
