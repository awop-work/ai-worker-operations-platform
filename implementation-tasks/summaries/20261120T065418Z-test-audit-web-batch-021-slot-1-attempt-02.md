# test-audit-web-batch-021 実行Summary

- Task: test-audit-web-batch-021
- Worker: slot-1
- Attempt: 6e85ed97-f6e5-427c-a8a9-8c306899e85d
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-20T06:54:18.856Z

## 実行結果

静的監査: tests/project-settings/api.test.ts は test 宣言30件、登録されるテスト30件。ループはすべてテスト本体内であり、追加のテスト登録はない。主分類は A 27件、U 3件、B/C/D/E/F 0件。Aは対象Webテスト内で対応する境界の代替を確認できなかった暫定評価であり、外部リポジトリまで含めた唯一性の証明ではない。実行状況とテスト価値は別軸で重なりうる。

## 変更Path

- なし

## 検証

- 静的読取: package.json、tsconfig.test.json、tsconfig.test-render.json、.github/workflows/ci.yml、対象テスト、関連テストおよび要件: 完了。テスト・ビルド・CI・git検証は実行していない。

## Findings

- 報告（未検証）: CI: package.json:16-17 の npm test は直下の dist-test/tests/*.test.js のみを実行するが、同時に tsconfig.test.json:9-14 は対象のネストした .ts も dist-test にコンパイルする。.github/workflows/ci.yml:59-71 は npm run check 後に dist-test/tests 配下の深さ2以上の *.test.js を find で収集し実行するため、本ファイルは通常CIの後段で実行対象。前段失敗やCI未起動の場合の実行は保証されない。tsconfig.test-render.json:10 は TSX のみを追加コンパイルし、対象の直接収集元ではない。Dとは判定しない。
- 報告（未検証）: 要件根拠: spec/requirements/02-project-access.md:36,52-59,69-81,119-125 はProject分離、招待、管理Roleと削除の重要性を示す。これらはサーバ側認可の証明ではなく、ここでの分類はBrowser側の契約検出に限る。
- 報告（未検証）: tests/project-settings/api.test.ts:16 A — failure classification does not invoke untrusted accessors: message/causeのgetterを実行せず認識可能なエラーを分類。各getterの漏洩・例外を検出。
- 報告（未検証）: tests/project-settings/api.test.ts:26 A — rejects ordinary Error tags and copies recognized failures safely: 偽装タグ・未知コード拒否、認識済みエラーのコピー時のprivateDetail除去。
- 報告（未検証）: tests/project-settings/api.test.ts:51 A — repository analysis flags preserve both states and reject invalid input: true/false保持と文字列の拒否。ループは各true/falseに対し有効・無効の両assertion、登録は1件。
- 報告（未検証）: tests/project-settings/api.test.ts:84 A — settings validation keeps independent unavailable and automation invariants: unavailableの正常受理と13種類の不正status/reason/current/items/metadata拒否。末尾のProxy length未読は検証順序の実装詳細で、契約検証と同じテストに混在。
- 報告（未検証）: tests/project-settings/api.test.ts:121 U — project Runner validation admits exactly the consistent connection triples without exposing them: status×reconnecting×reconnectStatusの12組、3組を受理しrunners非公開・freeze確認、残りを拒否。厳密な3組の契約上の必要性とfreezeの価値は確認不足。
- 報告（未検証）: tests/project-settings/api.test.ts:191 A — navigation access limited to enabled Project Admin: admin許可、member拒否、403拒否。ナビゲーション判定であってサーバ認可そのものは検証しない。
- 報告（未検証）: tests/project-settings/api.test.ts:222 U — dashboard repository setup reads only existing Project settings endpoint: repository設定が単一settings endpointから得られることに加え、全設定の初期4件・追加2件の呼出順、operation一覧と回数を検証。公開境界の価値と内部並列順序の脆さが混在し、ケース全体の分類は保留。
- 報告（未検証）: tests/project-settings/api.test.ts:275 A — settings and PROJECT_VIEW HTTP denials reject settings read: /settingsまたはPROJECT_VIEWの403をACCESS_DENIEDへ変換。後者の呼出件数4は実装順の補助assertion。
- 報告（未検証）: tests/project-settings/api.test.ts:297 A — management HTTP denials disable only denied operation: 両管理権限の各403を該当権限だけ無効・version nullとし、他2権限を維持。
- 報告（未検証）: tests/project-settings/api.test.ts:316 A — management outages and non-request errors never become permission denials: 2操作×503、INVALID_RESPONSE付き403、例外の3失敗をSETTINGS_UNAVAILABLEとして拒否。
- 報告（未検証）: tests/project-settings/api.test.ts:337 U — default settings client resolves fetch again for each request and preserves HTTP denial: global fetch差替え時の403・成功・503、GET/cookie/cacheと呼出回数。エラーとHTTP設定は重要だが、fetch再解決や正確な回数の独立した契約価値・重複は未確定。
- 報告（未検証）: tests/project-settings/api.test.ts:367 A — provider-free response and scoped membership states: provider非表示、members/invites正常、403 denied、空membersとinvite障害unavailableの区別。fixture自身のキー確認は実装回帰を直接検出しないが、他assertionは有効。
- 報告（未検証）: tests/project-settings/api.test.ts:415 A — membership parser requires boolean project creator marker: true保持、文字列・欠落をINVALID_RESPONSEで拒否。
- 報告（未検証）: tests/project-settings/api.test.ts:441 A — automation update sends C5 body and CSRF: エンコード済みproject path、setting/enabled/expectedVersion、CSRF、および応答version/current変換。
- 報告（未検証）: tests/project-settings/api.test.ts:476 A — repository registration posts only GitHub URL with CSRF: パス・URLのみのbody・CSRFと応答のproject/displayName。
- 報告（未検証）: tests/project-settings/api.test.ts:517 A — repository registration maps ownership conflicts: HTTP 409をREPOSITORY_CONFLICTに変換。テスト名の他Project非露出については、他Projectの詳細を含む応答を入力していないため検証しない。
- 報告（未検証）: tests/project-settings/api.test.ts:538 A — automation update maps a C5 version conflict: expectedVersion付き更新のHTTP 409をVERSION_CONFLICTへ変換。サーバの競合検査自体は未検証。
- 報告（未検証）: tests/project-settings/api.test.ts:558 A — membership and invite mutations use scoped API contracts: membership role、additional role、招待発行・取消の各method/path/body/CSRF、および返却値変換。updatePermission不存在も確認。
- 報告（未検証）: tests/project-settings/api.test.ts:684 A — participant removal uses server snapshot and C0 delete result: snapshot取得とproject/participant version・名前を含むDELETE、CSRFを検証。
- 報告（未検証）: tests/project-settings/api.test.ts:752 A — participant removal maps server safety rejection: LAST_PROJECT_ADMINのREJECTEDを成功扱いせずSAFETY_REJECTEDに変換。
- 報告（未検証）: tests/project-settings/api.test.ts:787 A — project deletion sends confirmation snapshot without refreshing it: snapshot GET後、同じversionと名称をDELETE bodyに入れ追加GETなし、CSRFも確認。
- 報告（未検証）: tests/project-settings/api.test.ts:844 A — project deletion never reports success for rejection or failure: PROJECT_BUSYとREMOVAL_INCOMPLETEをそれぞれPROJECT_BUSYとREMOVAL_FAILEDへ変換。
- 報告（未検証）: tests/project-settings/api.test.ts:883 A — project deletion preserves confirmation version for server stale rejection: snapshot取得後に現versionを変更し旧version送信・再取得なし・STALE_VERSIONをVERSION_CONFLICTに変換。:787と正常時の旧snapshot送信は重なるが、拒否応答の境界は異なる。
- 報告（未検証）: tests/project-settings/api.test.ts:930 A — invite safety rejection distinct from permission denial through API client: HTTP 403 body AUTH_CSRF_REJECTED→CSRF_TOKEN_MISSING、INVITE_ACCESS_DENIED→ACCESS_DENIED。fetch stubと実際のBrowser API clientを通す。
- 報告（未検証）: tests/project-settings/api.test.ts:945 A — repository unlink uses DELETE with CSRF and validates returned repository: body/path/CSRF、ACTIVE・別repository・別projectの応答拒否。
- 報告（未検証）: tests/project-settings/api.test.ts:965 A — repository unlink surfaces safety and access failures: HTTP 409→SAFETY_REJECTED、403→ACCESS_DENIED、503→UPDATE_UNAVAILABLE。
- 報告（未検証）: tests/project-settings/api.test.ts:972 A — repository registration preserves branch verification failures from HTTP body: 422のBASE_BRANCH_NOT_FOUND/REMOTE_NOT_ACCESSIBLEと503のBRANCH_CHECK_UNAVAILABLEをBrowser API client経由で保持。fetchはstubであり実ネットワークではない。
- 報告（未検証）: tests/project-settings/api.test.ts:985 A — settings denial returns without waiting for unrelated reads: 他fetchが永久未完了でもsettingsの403が期限内にACCESS_DENIEDとなることを検証。
- 報告（未検証）: tests/project-settings/api.test.ts:1003 A — permission outage returns without waiting for another permission: management 503がもう一方の未完了permissionを待たずSETTINGS_UNAVAILABLEになることを検証。
- 報告（未検証）: tests/project-settings/api.test.ts:1027 A — fallback invite mutation keeps CSRF, cookies, status and reasonCode handling: fallback DELETEのpath/method/cookie/cache/header/bodyと409競合、403 CSRF・不正JSON、200不正JSON、CSRF不正時の通信抑止を検証。
- 報告（未検証）: 本体内反復パラメータ: :16 message/cause; :51 true/false; :84 不正13応答; :121 AVAILABLE/PAUSED/OFFLINE × false/true × null/RECONNECT_REQUIRED（受理は AVAILABLE:false:null、PAUSED:false:null、OFFLINE:true:RECONNECT_REQUIRED）; :275 /settings・PROJECT_VIEW; :297 両management operation; :316 両operation×3 failure; :930 AUTH_CSRF_REJECTED・INVITE_ACCESS_DENIED; :965 409・403・503; :972 2種類の422と1種類の503。いずれも個別の node:test 登録ではない。
- 報告（未検証）: 代替候補として tests/project-settings/render.integration.test.ts:733 の削除UIと api.test.ts:883 はともにversion保持を見るが、前者はUIとモックAPI、後者はBrowser API requestとサーバ拒否変換で境界が異なる。したがってBとはしない。実HTTPサーバやDBを使うテストは対象ファイルに見られず、Eにする根拠もない。

## Follow-up

- :121 のRunner接続三要素の許容集合およびfreezeが正式なBrowser契約か確認する。
- :222 のGET開始順・回数、:337 のglobal fetch再解決と回数が保証対象か確認し、混在assertionを個別に最適化判断する。
- 基準commit 5583733c9cd364f7ea29028c2b09e6de6e3f7992 は会話冒頭の履歴情報と整合するが、現在HEADや作業ツリーをコマンドで検証していない。
