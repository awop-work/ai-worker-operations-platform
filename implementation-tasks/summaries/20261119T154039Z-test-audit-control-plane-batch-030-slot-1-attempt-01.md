# test-audit-control-plane-batch-030 実行Summary

- Task: test-audit-control-plane-batch-030
- Worker: slot-1
- Attempt: 8af7178f-54ee-4072-ab42-f993dc9f6864
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T15:40:39.985Z

## 実行結果

静的調査の結果、対象7ファイルには静的な test 宣言9件、登録されるテストケースも9件ある。主分類は A:5、D:3、U:1、B/C/E/F:0。DはCIでの実行状態を示し、テストの検出価値が低いという意味ではない。テストは実行していない。

## 変更Path

- なし

## 検証

- 静的なファイル読取・検索のみ: 対象の登録、assertion、CI設定を調査。契約に従いテストおよび外部接続は実行していない。

## Findings

- 報告（未検証）: tests/integration/awop-07-12-r2-remote-target-binding.test.ts:394 — A: PostgreSQLの正本binding作成・再読込。caller targetを信用せず、再試行の同一binding、immutable制約、対象不一致・他Task・証拠欠落・無効Snapshot・他Projectの拒否を検出する（同:412-559）。
- 報告（未検証）: tests/integration/awop-07-12-r4-atomic-cancel-terminal.test.ts:205 — A: remote/integrated Cancelの待機、証拠のidentity/sequence不一致拒否、成功、重複収束、Audit障害時のrollback、競合時のbounded retryと副作用不在、通知の再生成を同一ケースで確認する（同:218-510）。一部に内部retry回数の検査も含むが、実DBの原子性・復旧が主たる価値。
- 報告（未検証）: tests/integration/awop-07-12-r5-integrated-cancel-revert-binding.test.ts:318 — A: PostgreSQLでstale source作成のrollback、再起動後の読取・idempotent retry、post-revert証拠の不一致・stale拒否、正常attachと重複、他Project隔離、immutable制約を検査する（同:348-480）。
- 報告（未検証）: tests/integration/awop-07-12-r6-remote-cancel-transport.test.ts:238 — A: production bootstrapのHTTP routeとDBを通し同時claimの単一取得、古いResultの409、close→delete順序、重複Result、CancelとReservation解放、integrated revertの結果を検査する（同:244-490）。同:314-333の10反復は別テスト登録ではなく、operation、task、snapshot、target binding、action、sequence、payload、attempt、repository、repository bindingの各変更を同一テスト内で検査する。
- 報告（未検証）: tests/integration/awop-07-12-r6-runner-authentication.test.ts:86 — A: 実DB上のpairing一回限り、credential digest保存、restore generation変更後の再認証・旧credential失効、session置換、偽principalとstale generation拒否を検査（同:130-275）。
- 報告（未検証）: tests/integration/awop-08-01-map-integrity.test.ts:24 — U: 専用DB URLガードの境界検査。undefined、不正URL、MySQL、非ローカルhost、別DBを拒否し、localhostの専用DBを許可する（同:25-37）。6入力は1ケース内の反復と単一assertionであり動的登録ではない。安全上の価値はあるがA–Fのいずれに置くかは、他のDBガードとの同一境界・重複を確認できていない。
- 報告（未検証）: tests/integration/awop-08-01-map-integrity.test.ts:43 — D（価値はAと重複）: CIの通常checkでDB opt-inが0、専用gateへの登録も見当たらず、DBを使う本体は現行CIでskipされる。実行されればMap root/version、永続graph、Project跨ぎのFK拒否、stale version、evidenceの非認可、rollback等を検出する（tests/integration/awop-08-01-map-integrity/assertions.ts:180-249、同/negative-cases.ts:158-178、184-347）。単純削除せずDB gateへの配置を検討すべき。
- 報告（未検証）: tests/integration/awop-08-01-map-migration.test.ts:369 — D（実行状態）: CIでは上記と同様にskip。実行時はmigration適用、Map table、必須列、rootのdefault、FK削除規則を検査する（同:373-483）。migration適用自体は tests/integration/awop-08-01-map-integrity/assertions.ts:184-195 と重なるが、列や削除規則を含むケース全体の同一性は未確認なのでBとはしない。
- 報告（未検証）: tests/integration/awop-08-01-map-migration.test.ts:487 — D（価値はAと重複）: CIでは同様にskip。実行時はProject rootの一意性とcross-project Map EdgeのDB FK拒否を検査する（同:493-555）。Edge拒否は tests/integration/awop-08-01-map-integrity/negative-cases.ts:184-197 と重なるが、root一意性を含むケース全体についてBとは判定しない。
- 報告（未検証）: CI根拠: package.json:43-45,51-53 と scripts/quality/run-compiled-tests.ts:44-61,98-122 は通常checkのコンパイル済みテスト探索とgate除外を示す。tsconfig.control-plane-tests.json:93-94 は両Mapファイルをコンパイル対象に含める。.github/workflows/ci.yml:33-39 は通常checkにRUN_DATABASE_INTEGRATION=0を設定し、同:158-199 の手動database gatesは明示リストを使う。両Mapファイルは.github配下でgate登録が見つからず、それぞれのDBテストはopt-inでskipされる。
- 報告（未検証）: Cancelの5ファイルは .github/actions/run-product-database-gates/action.yml:53-64 に登録され、.github/workflows/ci.yml:158-199 のworkflow_dispatch product gateで実行対象。runner-authenticationは同workflow:68-78でPR critical gateにも登録される。.github/actions/run-database-gate/action.yml:31-43 はDB opt-inを1にする。実際のCI実行履歴や成功は未確認。
- 報告（未検証）: 要件上、requirements/07-conflict-and-gates.md:321-334 はRemote確認までCANCELINGとReservationを維持し、未統合のclose/delete、統合済みのrevertを要求する。requirements/12-acceptance-scenarios.md:239-249 も同じ利用者フローを規定する。
- 報告（未検証）: 宣言位置・case数は対象ファイル内の登録とloopを静的に確認した結果。登録時のパラメータ展開はなし。実行時のassertion内反復は前記transportの10変異およびDB URL検査の5拒否入力であり、テストケース数には加算しない。baseline 926772ffe2e8b13644de942190671860012db6c7 は依頼提供値で、現在のHEADは独立検証していない。

## Follow-up

- UのDB URLガードについて、同一入力・結果を検出する安定した代替を調査して分類を確定する。
- DのMap DBケースはCI未実行と検出価値を分けて扱い、実DB保証を維持できるgate配置または具体的な代替の確認後に整理する。
