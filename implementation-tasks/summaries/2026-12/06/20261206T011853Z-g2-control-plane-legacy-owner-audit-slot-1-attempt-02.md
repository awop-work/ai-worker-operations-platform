# g2-control-plane-legacy-owner-audit 実行Summary

- Task: g2-control-plane-legacy-owner-audit
- Worker: slot-1
- Attempt: 8be711fc-c592-426e-9e94-c151d1d3c074
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-06T01:18:53.492Z

## 実行結果

中央配布定義、本番のRustビルド、旧起動入口、DBとWebの保持境界を特定した。Stagingのruntime選択値と旧CI比較器ごとのRust代替網羅性は、指定された読取範囲だけでは確定できない。

## 変更Path

- なし

## 検証

- git cat-file -t 4de47f096d3308fdaf5f2e0edaf6441dbb16f268: commitオブジェクトが存在する。対象配布ファイルと互換性記録について、作業ツリーと指定コミットのgit diffは空だった。
- 指定されたローカルファイル、git status、対象差分の読取: 実施済み。テスト、配布、外部接続は実施していない。

## Findings

- 報告（未検証）: 観測: 中央specのHEADは1b4d7967a89e55a57ed8a07c58ef19822430d8a9。指定コミット4de47f096d3308fdaf5f2e0edaf6441dbb16f268と対象配布ファイルの内容は一致するが、HEADに対してはworkflow、配布スクリプト、互換性記録に未コミット変更がある。Control PlaneのHEADは3dc0c73554354d78095da29ef63d72f339b6bad8で、package.json、CI、Rust実装などに未コミット変更がある。以下のControl Plane CIとpackage.jsonの記述は作業ツリー版であり、HEADとの差を含む。
- 報告（未検証）: 観測: deployment/staging/release.json:9-12はControl Planeのdevelop、deployment/production/release.json:9-12はmainを指定し、ともにexpand-compatibleを要求する。両workflowの:86-116は通知されたsource SHAをcheckoutしたbranchの祖先であることを確認して固定する。したがってbranch先端そのものとは限らない。本番のdeploy-production.yml:65は中央main、非PR、明示的な有効化変数を条件とする。
- 報告（未検証）: 観測: deploy-production.yml:153-173、252-253、286-287、394-396ではNode依存取得・ビルド・梱包はWebのみ、Control PlaneはRust actionを選択する。action.yml:28-40、55-72は対象SHAとRust版を確認し、依存取得後にLinux amd64でoffline build、2回の梱包一致とチェックサムを確認する。Node runtimeは本番workflow:134-150とaction.yml:74-79で配布補助にも渡されるため、Control PlaneのRust化だけでNodeを配布基盤から全面撤去できるとは言えない。
- 報告（未検証）: 未確定: deploy-staging.yml:86-93はscripts/awop-opsでruntimeを解決し、:118-119、175-176、255-256、289-290と:397-399でNode/Rustに分岐する。解決器の実装は指定読取範囲外で、release.json自体にもruntime指定はないため、Stagingで現行入力に対して実際にどちらが選ばれるかは断定できない。
- 報告（未検証）: 観測: 中央のdeployment/staging/systemd/awop-control-plane.service:21とproduction側同所はRustバイナリを優先し、存在しない場合は同梱NodeまたはシステムNodeでNextを起動する。Control Plane側deployment/staging/systemd/awop-control-plane.service:20は旧Node入口。作業ツリーのpackage.json:12-15、24はdev/start/buildが既にRustで、build:webは旧Nextビルドとして残る。一方、HEAD版のdev/start/buildは旧Next経路である。旧unitやfallbackは撤去候補だが、G1受入とStaging選択経路の確認前にRust専用化できたとは判断しない。
- 報告（未検証）: 観測: Rust packager crates/awop-control-plane/src/bin/awop-package-release.rs:79-112はawop-dbと既存prisma/migrationsのSQL・lockを梱包し、チェックサムを検証する。中央deployment/staging/remote-preflight.sh:362-420は_prisma_migrationsの履歴とsourceを照合し、remote-deploy.sh:953-971、1056-1062、1118-1124はRustのplan、適用、再確認を行う。同:552-565、618-635には以前のRust/Prisma releaseを判別して確認する切戻し経路が残る。Production側remote-deploy.sh:206-226、571-584にも対応する照合がある。SQL履歴と既存永続形式は旧TypeScript本体と切り分けて保持する必要がある。
- 報告（未検証）: 観測: requirements/10-deployment-and-quality.md:89-91は公開APIと既存永続形式の維持、WebのTypeScript/Next.js継続を規定する。中央配布のWeb unitとWeb向けNodeビルド、Prisma migration資産、編集用のschema/client生成参照を、旧Control Plane起動経路と一括削除しない。package.json:25-30、37-40にはPrisma検証・生成と保守用参照が残る。
- 報告（未検証）: 観測: Control Plane作業ツリーのci.yml:18-27、41-88はRustのformat、clippy、test、release build、再現性とDB契約をcheckの基礎にする。:96-123、153-183、187-221にはmigration、認証、Runner、削除、restore、競合などのDB検証が定義される。ただし定義の存在は実行成功や旧テストの完全な代替を示さない。HEAD版のcheckはNodeのnpm run checkであり、この切替は未コミット差分である。
- 報告（未検証）: 観測: ci.yml:228-292にはPRで走る旧TypeScriptのcritical DB gatesとResult continuation、:299-338には手動のintake lifecycle、task-workflow-continuity.yml:3-10、36-55には変更対象に応じたPrisma実DB Human Gateが残る。認証・権限、Runner登録と失効、競合、招待、復元、Result continuation、intake、Human Gateについて、個々の旧条件とRustの同等検証を対応付け、必須CIでskipせず実行されることを確認してから比較器を撤去する必要がある。指定範囲には各テスト実装が含まれず、完全な1対1対応は未検証。
- 報告（未検証）: 観測: docs/migrations/rust/compatibility-matrix.md:50-62は固定された旧比較器とローカル互換性試験の範囲を記録し、:131-139は公開Stagingの旧版切戻し試験を受入対象から外した一方、通常Taskの受領・実行・結果返送などの残作業と、G1受入後にG2で旧配布・比較器を撤去する順序を記す。これは記録上の証拠であり、現在の実Stagingや本番の稼働状態を確認したものではない。
- 報告（未検証）: 提案: まずStaging runtime解決器と選択済みsource SHAを確認し、G1の署名済みRunnerと通常Taskの受入、必要な復元・安全処理の証拠を揃える。次に旧CI各gateのRust対応と必須実行結果を確認し、旧比較器を撤去する。その後、旧Control PlaneのNode build・unit fallback・旧release切戻し分岐を、配布・回復条件の整合を確認しながら撤去する。migration履歴、Web、必要な配布補助は維持する。runtime選択、同等テスト、DB整合またはG1受入が不明・失敗なら該当撤去を止める。

## Follow-up

- Stagingのruntime選択を確定するため、scripts/awop-opsのresolve-notified-target実装と必要な関連定義の読取範囲を追加する。
- 旧DB gateとRust検証の対応を確定するため、各対象テストとRust側テスト実装、および実行結果の読取範囲を追加する。
