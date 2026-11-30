# rust-m0-protocol 実行Summary

- Task: rust-m0-protocol
- Worker: slot-2
- Attempt: b2572a79-debd-4935-a022-c51f50ea6028
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-22T16:47:28.503Z

## 実行結果

指定2コミットの公開入口、登録範囲内のソース差分と再利用可能なテストを読み取り専用で調査した。P2/P3/P4の定義と生成対象の詳細は提示範囲から確認できず、所有割当と公開シンボルの完全な件数目録は未完了。

## 変更Path

- なし

## 検証

- git rev-parse、git ls-tree、git diff、git show、git grep: 指定コミットと登録済みのProtocol読み取り範囲を静的に比較。テスト、ビルド、外部接続は実行していない。

## Findings

- 報告（未検証）: 【比較基準】Consumer互換基準として依頼で指定された固定版は protocol@11c5bc6ea5aac5b6b335536417daa01259e966be、比較対象mainは protocol@296bd656a0190f70d297074cdfde61ddb5f7e20b。Consumer側の実際の依存指定は今回の読み取り範囲外のため独立確認していない。
- 報告（未検証）: 【公開入口】両版の protocol/package.json は12入口を定義する。内訳はルート1、境界別3（common、browser-api、runner-api）、互換用の個別subpath 8（contracts、health、internal-api-contract、map-change-set-draft-contract、operation-identity、pairing-client、runner-protocol-contract、runner-transport-contract）。各入口にtypesとimportがあり、配布指定はdist、package versionは0.1.0。実際のpack内容は未検証。
- 報告（未検証）: 【所有境界】protocol/README.md、common/index.ts、browser-api/index.ts、runner-api/index.tsによれば、commonは共有ID・Envelope等、browser-apiはBrowser境界、runner-apiはRunner境界を公開する。internal-api-contractはBrowserとRunnerの双方から公開される。BrowserとRunnerのcontract versionはそれぞれ1、supported versionは各[1]。protocol/tests/boundary-entrypoints.test.tsは12入口と一部の公開値・aliasを確認しているが、全公開シンボルの列挙ではない。
- 報告（未検証）: 【ファイルと差分】登録された3ソースディレクトリは両版とも35ファイル（common 7、browser-api 3、runner-api 25）で、これらとREADME.mdに差分はない。mainのtestsは24ファイル、固定版は23ファイル。差分はpackage.jsonの開発依存@types/node追加、tests/tsconfig.json追加、既存テスト4ファイルの変更。公開入口定義と登録範囲の契約ソースは同一だが、ルート入口の実体は読み取り範囲外であり、全export・配布物の同一性までは断定しない。
- 報告（未検証）: 【テスト差分】固定版からmainでは、protocol/tests/internal-api-contract.test.tsのProxyによるObject.defineProperty差替え1件、runner-protocol-contract.test.tsの後続フィールド・配列要素の読み取り順2件、shared-contracts.test.tsの読取・代入順や組込み関数差替え3件が削除されている。repository-scope-assessment.test.tsの64 MiB境界2件は、複数MapとUTF-8文字を含む1件に再構成された。ソースが同一でも、固定版にあった6件の回帰証拠はmainで失われている。
- 報告（未検証）: 【欠落・null・未知field】protocol/tests/internal-api-contract.test.tsは必須5 fieldの欠落、undefined、未知fieldおよび診断順を例示する。protocol/tests/task-worktree-identity.test.tsは省略・undefinedを許す任意Binding IDと、必須fieldの欠落・null拒否を例示する。protocol/common/contracts.tsの共有Envelopeは余分なfieldを無視する一方、common/internal-api-contract.tsは未知fieldを拒否するため、生成時に一律のclosed-object規則を適用できない。
- 報告（未検証）: 【union・整数】protocol/tests/runner-protocol-contract.test.tsは会話operationごとのpayload、未知operation、revisionの負数・小数・MAX_SAFE_INTEGER超・2,147,483,648を含む拒否例を持つ。protocol/tests/request-intake-contract.test.tsはCLARIFYINGとCONTRACT_DRAFTの分岐を例示する。protocol/tests/result-event-delivery.test.tsはMAX_SAFE_INTEGER境界を扱う。各unionの全分岐と各整数fieldの上限が同一であることは未確認。
- 報告（未検証）: 【文字長とバイト】protocol/runner-api/task-worktree-identity.tsは長さをUTF-16 code unitで数えると明記し、tests/task-worktree-identity.test.tsはASCII境界と日本語・絵文字のUTF-8ハッシュを検証する。tests/task-workflow-contract.test.tsは絵文字によるUTF-8 JSON byte上限を検証する。補助平面文字を使ったUTF-16長の境界、孤立サロゲートの移植用ベクトルは今回の確認では見つかっていない。
- 報告（未検証）: 【Digestとキー順】protocol/common/operation-identity.tsの通常DigestはJSON.stringifyした値をUTF-8化してSHA-256を計算し、tests/operation-identity.test.tsに既知値と失敗例がある。一方、runner-api/initial-impact-supervisor-proposal.tsのsemantic input digestは再帰的にキーをsortし、ルートのinitialImpactとinitialImpactProposalを除き、undefined値を除外してから通常Digestを使う。tests/initial-impact-supervisor-proposal.test.tsは順序違い、ルート除外、疎配列拒否を示す。整数風キー、非BMPキー、数値表現やescapeを含む言語間の固定Digestベクトルは今回の確認では見つかっておらず、JavaScriptのObject列挙とJSON.stringifyの実挙動を含めた仕様化が必要。
- 報告（未検証）: 【公開エラー】protocol/tests/internal-api-contract.test.tsは9種類の固定メッセージ、許可されたfield、無効なcode・field、直列化例を検証する。protocol/tests/boundary-entrypoints.test.tsとtests/error-api.types.tsは公開値や型の一部を検査する。生成候補では内部例外や未知field名を公開エラーに混ぜず、結果型・throw型の違いを境界ごとに保つ必要がある。

## Follow-up

- P2/P3/P4の正式な担当範囲と生成対象を含むタスク契約または該当要件を提示し、所有割当と優先順位を確定する。
- ルートentrypointとビルド設定を含む読み取り範囲、および必要ならConsumer依存指定の確認範囲を指定する。公開シンボルの完全目録と配布ファイルの確証には追加の証拠が必要。
- Coordinatorで、固定版の失われた6件のテストを移植対象に含めるか判断し、UTF-16境界とDigestの言語間固定ベクトルの不足をM0台帳へ記録する。
