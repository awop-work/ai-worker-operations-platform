# review-g2-rust-remote-deploy-bootstrap 実行Summary

- Task: review-g2-rust-remote-deploy-bootstrap
- Worker: slot-1
- Attempt: c6d49729-e229-4c9b-91be-674b91618aab
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-07T09:09:52.602Z

## 実行結果

明示的なRust Control Planeの配布では、ローカルのNode実行は避けられる一方、awop-nodeの生成物への組込み・転送と、リモートでの複数のNode呼出しが残る。既存Rust helperの再利用候補はあるが、CLI未接続の関数と入出力・失敗時挙動の差を確認する必要がある。ファイル変更、テスト実行、外部接続は行っていない。

## 変更Path

- なし

## 検証

- 指定ファイルの静的読取とSHA-256確認: 実施。版は各findingsのSHA-256で識別。テストは契約に従い未実行。

## Findings

- 報告（未検証）: 根拠となる要件: requirements/10-deployment-and-quality.md:91はControl Planeと対象運用ToolingをRust移植対象とし、WebをTypeScript/Next.jsとする。同:142はMigration状態や互換性が不明なら停止を継続すると定める。
- 報告（未検証）: 観測: 両環境のdeploy.sh:5-12,27-39,122-145では、DEPLOY_TARGET=control-planeならローカルnode --versionとNodeによるmanifest検査を通らずvalidate-control-plane-deployを使う。ただし.nvmrc形式、awop-nodeの存在・非symlinkを要求し、awop-nodeとRust用awop-opsをともに転送する。Web側はローカルNodeのversion、checksum、manifest検査を通る。版: staging/deploy.sh eb0de6d6da8303b35e42c0c442e1c550ae53054c5856489cbef72cb145da88eb、production/deploy.sh 115f31789e3cbfe3098c01eb8368b2529316fdf3b4b7ac32c163b748640b82a8。
- 報告（未検証）: 観測: Rust release buildもNodeファイルに依存する。.github/actions/build-rust-control-plane/action.yml:85-105はpreflight時にLinux awop-dbとawop-opsをビルドし、release時はcontrol-plane-rust-releaseにruntime/.awop-runtime/bin/nodeを渡す。release.rs:785-817はdeploy validatorでawop-nodeを読みhashを出力し、同:1030-1044はrelease生成のbootstrap-node引数を要求する。action版 d38806d1d11d4efb0817df90cc1e335d8c05798416bffdb525efba6e5db80b56。
- 報告（未検証）: 観測: リモートRust配布で実際に到達するNode呼出しは、両remote-deploy.shで(1) bootstrapのversion検査とrelease manifest・artifact digest検査（staging:18-103、production:17-120）、(2) Rust helperが検証したpreflight metadataから状態・pending・stagesを抽出（staging:238-263、production:255-280）、(3) release record生成（staging:267-361、production:282-380）、(4) 失敗時の既存成功record確認（staging:365-380、production:384-399）、(5) 条件付きrollback時の直前record検証（staging:516-554、production:535-573）、(6) 展開前Rust archive entry検査（staging:768-782、production:785-799）、(7) migration再確認成功後のapplied JSON生成（staging:1132-1139、production:1145-1152）。さらにStagingのRust成功時は受入receipt出力にNodeを使う（staging:704）。版: staging/remote-deploy.sh d1fd6e4ca96ac8e04ed2efdfd5f842f4e6827cbdbb73d7cb42f7c998661f80d5、production/remote-deploy.sh 04639f690e5ead646600f524fdaa1e854187c4d30eed86a70a1b2845470399de。
- 報告（未検証）: 区別: 両remote-preflight.sh:17-37,48-82,184-189,351-365ではControl Planeはawop-opsとawop-dbを使い、Nodeでのmanifest解析とrecord生成はWeb分岐である。ただし両環境ともNode version引数の形式は検査する。またRust配布のrollback先が旧Node Control Planeの場合は、旧releaseのNode/Prismaによるschema確認が条件付きで残る（例: production/remote-deploy.sh:583-609,649-670）。これはRust新release自身のbootstrap呼出しと区別する必要がある。版: staging/remote-preflight.sh 8839189a832ace45ce087c6cdd453cb0a93bf8e212465609f3ba34421fc20892、production/remote-preflight.sh 5991015f760394f7e25edc3408fd8cb9d625cc0fbd4b286196740f5b89c1cd4d。
- 報告（未検証）: 提案: release.rs:823-850のvalidate_remote_manifestはremote manifest検査用の8行を返し、同:441-523のvalidate_release_archiveは展開前にentry型・mode・重複・payload checksum等を検証する。ただしmain.rs:22-42には両関数のCLI接続がなく、archive検査は現行のtar listing検査より追加制約を持つ。既存の妥当なartifactとの受入差、出力と失敗伝播をfixtureで確認してから接続する。
- 報告（未検証）: 提案: release.rs:46-144のwrite_release_recordはRust Control Plane recordの生成候補だがmain.rsにdispatchがない。recovery.rs:104-181のrelease-record-statusとverify-prior-releaseはmain.rs:33-35から使用可能で、それぞれ成功record保護とrollback時のprior identity・migration evidence検査に対応する。前者はstdin JSONを要求し、現行のENOENTを空結果とする挙動は呼出し側で保持する必要がある。後者も既存のroot権限下の読取と失敗時停止を維持する。release.rs版 6b9ce57c55fc71495fde98bc8bbdde64792deccec701003f6d81df85755018c0、recovery.rs版 f60c6d280440650c1a083d82ff53ed233f5c4543178d6783c8cc55d43d86d85c、main.rs版 ef3b6600925eac9268afadc55d6c3551232f26e2283f99ec3411fcea9777e076。
- 報告（未検証）: 未解決: verify-control-plane-preflightはJSONを返す（release.rs:556-577）ため、そのmetadata展開、applied JSON生成、Staging receiptの単一行化をNodeなしで行う既存CLIは指定範囲では確認できない。control-plane-preflight-recordはpreflight用であり、release recordの代替とは限らない。recovery-decisionは入力された証拠の判定であり、drain・schema確認・停止・hold操作自体を実行しない（recovery.rs:20-49）。awop-nodeを削除するにはrelease生成・validator・転送・remote引数を一体で変更する必要がある。
- 報告（未検証）: 必要な局所fixture: 両環境の明示Rust経路でローカル・リモートのNode実行を禁止し、awop-nodeなしでrelease生成からtransfer・deployまで通ること。Webと旧Node rollbackの条件付き経路は別に保持する。改ざんmanifest、attempt、artifact、archiveの型・mode・重複・checksumとverifier checksumを切替前に拒否する。
- 報告（未検証）: 必要な局所fixture: preflightのsource migrations・pendingと再取得planの名前・順序・checksum不一致、hold未確認・drain未完了・既存hold、旧service停止失敗、migration失敗または再確認失敗をそれぞれ注入し、順序と切替禁止・不明状態の停止継続を検証する。成功時はpreflight→hold/drain→必要な旧service停止→migration→切替→health/schema確認→所有hold解除を確認する。
- 報告（未検証）: 必要な局所fixture: prior recordの欠落・不正・読取不能・成功済みrecord保護、互換性不明、Rust/旧Nodeのprior、rollback時のschema・health失敗、Staging receiptとProduction provenanceを確認する。既存clean-deploy.test.ts:1037-1465,1467-1476,1594-1602,1666-1678に関連fixtureがあるが、同:1085-1104のfixtureはrecord処理のNode使用を拒否する一方、現在のremote-deploy.shはNodeを呼ぶため、この版での成功は推定できない。テスト版 cc2047d2328552c7967b5e1f8d3881cd34655ba3ba39692854815e7f5b313d55。

## Follow-up

- なし
