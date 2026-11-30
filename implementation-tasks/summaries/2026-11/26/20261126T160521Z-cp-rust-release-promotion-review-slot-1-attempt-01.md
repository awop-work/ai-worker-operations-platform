# cp-rust-release-promotion-review 実行Summary

- Task: cp-rust-release-promotion-review
- Worker: slot-1
- Attempt: 5471dc37-00f8-48b8-8b55-4c8d38621207
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-11-26T16:05:21.193Z

## 実行結果

現行の中央配布経路は各環境でControl Planeを再ビルドするため、Stagingで検証したRustアーカイブそのものをProductionへ昇格する契約はない。同一性、昇格元の成功記録、環境別unitを分けて扱う変更が必要。

## 変更Path

- なし

## 検証

- 指定されたdeployment/staging、deployment/production、.github/workflowsおよび関連要件の読み取り: 完了。環境の起動、配布、外部接続、テスト実行は行っていない。

## Findings

- 報告（未検証）: 【観測】[Production workflow](../../[local path omitted]
- 報告（未検証）: 【観測】両環境のremote-deployはアーカイブとservice.unitを連結したartifactDigestを検証し、その先頭16桁をreleaseIdに含める。Production側の実装は[remote-deploy.sh](../../[local path omitted]
- 報告（未検証）: 【提案】Control Planeに限り、Stagingで検証したアーカイブの完全なSHA-256と昇格元の成功attemptを信頼できる入力としてProductionへ渡し、受信アーカイブのSHA-256を比較して不一致・欠落時は切替前に失敗させる。Staging workflowの保存・成功証拠の確定箇所、Production workflowの取得・検証箇所、両deploy.shとremote-deploy.shのmanifest検証を揃える。取得先と証拠の真正性をどう確保するかは未決定であり、同梱された自己申告のhashだけでは不十分。
- 報告（未検証）: 【提案】既存のartifactDigestはアーカイブと環境別unitの組を識別する用途に維持し、別にarchiveDigestを記録する。unitが環境間で異なれば同じアーカイブでもartifactDigestとreleaseIdは異なるため、releaseId同士の比較を昇格判定に使わない。manifest生成、送信前・受信後検証、および[record_release](../../[local path omitted] ID・成功run/attemptを追加する。build記録のworkflowRunIdは現在のProduction attemptを指すため、昇格元のbuildとProduction deployのattemptを区別する。
- 報告（未検証）: 【観測と条件】[Staging unit](../../[local path omitted] unit](../../[local path omitted] binaryを優先し、なければNodeへフォールバックする。ProductionではProduction側unitを選び、アーカイブとは別に完全性を検証・記録する。Rust専用を要求する契約を採る場合は、両unitと受信検査でbinaryの存在・実行可能性を必須化し、Nodeへの黙示的フォールバックを拒否する必要がある。
- 報告（未検証）: 【観測と条件】[Production remote-deploy.sh](../../[local path omitted] Planeにも同梱Node runtimeを必須とし、721行以降でPrisma tree、829行でnpm migrationを使用する。Rustアーカイブの内容やMigration実行契約がこれらを満たさない場合、単なるhash追加では昇格できず、両環境の対応箇所とpreflightのschema・Migration照合を契約に沿って変更する必要がある。既存のProduction preflight、Migration安全境界、rollback成功記録照合は維持する。
- 報告（未検証）: 【隔離検証案】[Staging README](../../[local path omitted] fixtureを拡張し、同じアーカイブと異なるunitでarchiveDigestが一致し組のartifactDigestが変わること、改ざん・昇格元失敗・証拠欠落を切替前に拒否すること、成功時に両attemptとdigestが記録されることを確認する。Rust binary欠落、既存release再利用、旧成功recordを用いるrollbackも対象とする。実環境・配布を実行せず、fixtureのmockによる検証とする。実Hostの起動やDB互換性の証明にはならない。

## Follow-up

- 昇格対象アーカイブの取得・保持先、Staging成功証拠の信頼境界、Productionに許可するcommitとStaging検証commitの関係を確定する。
- Rustアーカイブに同梱するNode runtime、Prisma schema、Migration実行手段と、Rust必須時のフォールバック方針を確定する。
