# test-audit-web-batch-001 実行Summary

- Task: test-audit-web-batch-001
- Worker: slot-2
- Attempt: d033139e-2327-4a3e-a4e3-204ea2122111
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-19T14:29:20.887Z

## 実行結果

静的調査で対象2ファイルの16宣言を分類: A=15、U=1、B=C=D=E=F=0。各宣言は複数の検出対象を含み得るため、Aは全assertionが不可欠であることを意味しない。実行状態と検出価値は独立しており、実行経路の存在は実行成功を意味しない。テスト実行・ファイル変更・外部接続はしていない。

## 変更Path

- なし

## 検証

- 静的読取: 対象テスト、package.json、tsconfig.test.json、tsconfig.test-render.json、.github/workflows/ci.yml、関連テストとAPI client: 16個のtest宣言を確認。実行・動的検証なし。

## Findings

- 報告（未検証）: 実行経路: .github/workflows/ci.yml:59-71 は先行ステップ成功後に npm run check と render test の収集・実行を行う。package.json:16-17 と tsconfig.test.json:13 により api-client.test.ts は通常testの対象。tsconfig.test-render.json:3-10 は TSX test をコンパイルし、CIの find は2階層以上の *.test.js を収集するため navigation.render.test.tsx は対象。ローカル npm test 単独では後者は対象外。CI実行結果は未確認でありDの根拠ではない。
- 報告（未検証）: tests/api-client.test.ts:9 — A: Browser API Client calls the default fetch with the global receiver for GET, POST and DELETE。global fetchのreceiver、3メソッドのURL、GET/POST methodおよびPOST CSRFを確認。偽fetchが不正receiverを拒むため、browser互換性に関わる回帰を検出する。
- 報告（未検証）: tests/api-client.test.ts:46 — A: DELETE sends cookies and CSRF without a body and accepts 204 without reading JSON。エンコード済みpath、DELETE、same-origin credentials、no-store、CSRF、bodyなしと204のJSON非読取を確認。204成功値自体の明示assertionはない。
- 報告（未検証）: tests/api-client.test.ts:65 — A: DELETE preserves rejection status and rejects unexpected success or network failure。401/403/404/503の失敗status、200/202の不正成功status、ネットワーク例外の伝播を検証するループ。
- 報告（未検証）: tests/api-client.test.ts:86 — A: every method refuses unsafe paths before injected fetch and normalizes accepted paths。5メソッド×6種の外部URL・非API・traversal・backslashをINVALID_PATHとしfetch未呼出を確認、5メソッドで正規化とfragment除去も確認。same-origin境界は AGENTS.md の制約に対応。
- 報告（未検証）: tests/api-client.test.ts:109 — A: GET and POST preserve envelope, headers, idempotency and body absence。4メソッドの成功結果と、method・credentials・headers・body・idempotency key、およびundefined bodyと空文字headerを確認。idempotencyのサーバ側実現そのものは検証しない。
- 報告（未検証）: tests/api-client.test.ts:130 — A: HTTP failure precedes JSON validation and only payload methods read server codes。5メソッドで403を返し、status維持、payloadのserverCode取得、他メソッドの非読取を区別する。検証対象はクライアントの失敗contractで、認可実施ではない。
- 報告（未検証）: tests/api-client.test.ts:151 — U: server codes retain the exact uppercase length boundary and ignore malformed error bodies。10種のcodeで正規表現・100文字境界、4種の不正bodyでstatus維持を検証。src/browser/api-client.ts:67-77 に実装はあるが、この正確な許容文字・長さが公開契約か内部防御かの根拠が不足。末尾不正bodyの耐障害性は独立の価値がある。
- 報告（未検証）: tests/api-client.test.ts:163 — A: JSON failures and non-record successes preserve envelope versus payload status data。5種の不正または非record body×GET/POST 4操作でINVALID_RESPONSEとstatus差を確認し、同4操作で元のnetwork例外を確認。
- 報告（未検証）: tests/api-client.test.ts:180 — A: each failed request returns its own status and does not retain earlier failures。連続する403・409で各結果が独立したstatusを持つことを確認。参照不一致assertionは実装寄りだがstatusの混入防止は利用可能な失敗contract。
- 報告（未検証）: tests/console-navigation/navigation.render.test.tsx:98 — A: Project navigation shows skeletons for every item while access is loading。未解決accessに対しリンクなし、4ラベルのbusy statusおよび4 skeletonを確認。project-navigation-label.test.ts:31-54 はMapsの同部分を別途確認するが、4項目全体を代替しない。
- 報告（未検証）: tests/console-navigation/navigation.render.test.tsx:113 — A: Project navigation always exposes the implemented Project screens。7 routeでencoded projectの4リンクを確認し、名前loading、brand、不要表示の不在、mobile/desktop toggleの初期ARIA、隠れたuser menu、content regionなども確認。多くのCSS・SVG・属性順のassertionは重要な画面遷移とは別に脆弱性を評価可能。
- 報告（未検証）: tests/console-navigation/navigation.render.test.tsx:148 — A: Project settings navigation stays hidden when settings access is denied。拒否時にsettings linkとラベルがないことを確認。UI表示のテストであり認可の証明ではない。sidebar.interaction.test.tsx:211-243 はcollapsed時の許可・拒否を確認するが、通常表示とは条件が異なる。
- 報告（未検証）: tests/console-navigation/navigation.render.test.tsx:157 — A: home is the login screen and /projects is the membership entry。各pageの返すcomponent typeを確認し、入口のrouting配線の変更を検出する。実際のbrowser routing・ログイン操作は未検証。
- 報告（未検証）: tests/console-navigation/navigation.render.test.tsx:162 — A: composed RootLayout and ProjectLayout provide unique skip targets before and after project navigation。合成layoutで2 skip link、対象ID、重複IDなし、navigation後のcontent、focus可能targetとlabelを確認。実際のkeyboard focus移動は実行しない。
- 報告（未検証）: tests/console-navigation/navigation.render.test.tsx:182 — A: Project navigation selects the active screen on every Project route。dashboard、task一覧・詳細、request一覧・詳細、gates、maps、settingsの8経路でcurrent labelを確認し、project homeリンクとproject一覧リンク不在も確認。
- 報告（未検証）: tests/console-navigation/navigation.render.test.tsx:203 — A: Request routes use Task navigation as a keyboard-accessible return to the Task list。request一覧・詳細でtaskへのanchor、current、表示label、request用anchor不在、詳細のtabindex=-1不在を確認。:113 と :182 が一部重複するが、label・tabindex等の全assertionを同じ条件で代替しない。実際のkeyboard操作は未検証。
- 報告（未検証）: 基準commit 5583733c9cd364f7ea29028c2b09e6de6e3f7992 は依頼で指定され、提示された開始時statusの短縮commitと整合する。現在HEADの独立検証は行っておらず、後続変更の有無は確定できない。既存監査分類は参照していない。

## Follow-up

- Uのserver error code文字種・最大長が公開contractかどうかを正式Ticketまたは契約所有者に確認する。
- 正確な現時点のcommitとCI実行結果が必要なら、別途read-onlyのGit・CI evidence確認を行う。
