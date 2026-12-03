# audit-dashboard-guard-published-inputs-dec03 実行Summary

- Task: audit-dashboard-guard-published-inputs-dec03
- Worker: slot-2
- Attempt: fc85a745-e165-498e-9e63-1fea165ce65f
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T15:39:26.074Z

## 実行結果

旧版の呼出元と主要な別名の製品マッパーを照合した。指定された条件の単体試験は実行していないため、受入条件は未完了。

## 変更Path

- なし

## 検証

- git grep -n -E 'invalidOptionalField|invalidOptionalProjection|invalidCreator' 26d9455: 旧製品の呼出元は3ファイル、計55呼出箇所。invalidOptionalField 24、invalidOptionalProjection 28、invalidCreator 3。定義ファイル内の再帰・内部呼出は除外。gitは一時キャッシュ作成警告を出したが検索は終了コード0。
- dashboard-primitive-inputs.tsv の確認: 既存の基本入力比較結果を確認した。任意欄ガードの条件ごとの単体試験結果としては確認できず、新規実行もしていない。

## Findings

- 報告（未検証）: 観察: 26d9455 の呼出元は src/app/api/projects/dashboard-read/route-serialization.ts の27箇所、route-serialization-task-details.ts の14箇所、route-serialization-integration.ts の14箇所。定義は同ディレクトリの route-serialization-primitives.ts:28-38。
- 報告（未検証）: 観察: Map version の任意欄は repositoryName/repository、baseBranch/branch、baseCommitSha/commitSha を受け入れる。旧DBマッパー src/control-server/persistence/project-dashboard-read-model-map-mapping.ts:232-242,259-272 は正規名を出力する。initialAnalysis も同ファイル:561-576 で repositoryName、baseBranch、runnerDisplayName を出力し、repository、branch、runner の別名を出力しない。Rust の crates/awop-control-plane/src/browser_dashboard_maps.rs:93-113,151 も正規名を組み立てる。
- 報告（未検証）: 観察: createdBy は createdByDisplayName にフォールバックし、オブジェクトなら displayName/name を読む。旧DBマッパーは Map では project-dashboard-read-model-map-mapping.ts:241,268、Artifact/Evidence では project-dashboard-read-model-integration-mapping.ts:93-99,198-205 で createdBy の文字列または null を作る。Rust は browser_dashboard_maps.rs:100,113、browser_dashboard_details.rs:133-135,344-346 で createdBy を出力する。
- 報告（未検証）: 観察: Evidence の kind/evidenceKind と summary/safeSummary は旧 route-serialization.ts:258-259 の代替入力だが、旧DBマッパー project-dashboard-read-model-integration-mapping.ts:198-205 は DB の evidenceKind と safeSummary から正規の kind と summary を生成する。Rust browser_dashboard_details.rs:344-346 も kind と summary を出力する。
- 報告（未検証）: 観察: Integration snapshot の contentIdentifier/codeDigest は任意欄ガード自体の別名ではないが、同じ製品シリアライザの代替入力である。旧 project-dashboard-read-model-integration-mapping.ts:306-336 は保存済み summary の codeDigest または contentIdentifier を読み、contentIdentifier を出力する。保存JSON内の別名と、シリアライザに渡る投影の名前は区別が必要。
- 報告（未検証）: 観察: invalidOptionalField は projection が null で、正規名と指定された別名の双方が非 null・存在する場合に限り無効と判定する。invalidCreator は raw がレコードなら projection が null でも無効としない。これはソース上の条件の読み取りであり、単体試験の実行結果ではない。
- 報告（未検証）: 未解決: integration の envelope/payload、snapshot/evidence と候補の代替経路を含め、全DB由来入力について別名が製品投影に到達しないことは確定していない。Rust側も閲覧した作業ツリーのソースであり、固定版との一致は確認していない。

## Follow-up

- 指定された既存入力表を使って任意欄ガードの条件を単体試験し、残る integration の製品経路と Rust ソースの固定版を照合する。
