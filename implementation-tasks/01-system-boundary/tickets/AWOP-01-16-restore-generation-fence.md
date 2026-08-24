# AWOP-01-16: Restore Generation Fence

- 状態：TODO
- 優先度：P0
- 見積もり：1人日
- 対応要件：`requirements/01-overview.md` 3.2、`requirements/10-deployment-and-quality.md` 18.3
- 対応AC：AC-17、20.1共通安全確認
- 親チケット：AWOP-01-04
- 依存：AWOP-01-14、AWOP-01-02のGeneration契約

## 目的

現在のRestore Generationと一致する書込みだけを受理し、古い世代からのCommand、Result、Event、Artifact更新を永続化前に拒否する。

## 対象

- [ ] Transaction内で現在Generationを取得し、入力Generationと比較する
- [ ] 古い、未来、または精度を失うGenerationを副作用なしに拒否する
- [ ] Command、Result、Event、Artifactの書込み境界へ同じFence結果を返す
- [ ] DBの`BigInt`と共有Envelopeの安全な整数境界を検証する

## Write Scope

- `src/control-server/persistence/generation-fence.ts`
- `tests/unit/generation-fence.test.ts`
- `tests/integration/awop-01-04-generation-fence.test.ts`

Schema、Migration、共有Contract、Backup／Restore処理の変更が必要な場合は実装せずCoordinatorへ返す。

## 対象外

- Backup取得、Restore実行、Runner再接続、Credential失効
- 新しいGeneration列やIndexのSchema／Migration
- 業務状態遷移、横断E2E、Release Runbook

## 受け入れ条件

- [ ] Current Generationだけを受理する
- [ ] 古い／未来Generationの書込みを副作用なしに拒否する
- [ ] Command、Result、Event、Artifactで同じ拒否規則を使用する
- [ ] Generation境界で丸め、オーバーフロー、Secret漏えいがない

## 検証

- [ ] Unit Test
- [ ] Current／stale／future GenerationのDB否定Test
- [ ] `BigInt`境界とTransaction内の一意性確認

## 実装メモ

復元操作そのものはAWOP-10-04／10-05へ残し、このTaskでは永続化前のGeneration Fenceだけを実装する。
