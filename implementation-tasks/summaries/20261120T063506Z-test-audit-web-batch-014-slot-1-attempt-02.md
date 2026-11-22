# test-audit-web-batch-014 実行Summary

- Task: test-audit-web-batch-014
- Worker: slot-1
- Attempt: 354e63f5-9262-4528-8705-7bd35b8eb200
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-20T06:35:06.275Z

## 実行結果

静的監査: 57個のtest宣言から70実行ケースが登録される。一次分類はA 64、U 6、B/C/D/E/F 0。重要な利用者向け表示・操作、承認前の鮮度確認、失敗後の復帰をAとし、主にレイアウトや表示方針を検査するものは価値・代替の証拠不足としてUとした。実行状態と価値は別軸であり、CI対象であることは成功や有用性を意味しない。

## 変更Path

- なし

## 検証

- 静的読取: 対象test、package.json、CI workflow、tsconfig.test-render.json、render-loader、関連要件: 実行・変更なし。CI経路と宣言・ケースを確認。テストの成功、実ブラウザ動作、厳密なbaseline一致は未検証。

## Findings

- 報告（未検証）: 実行経路: package.json:16-17の通常testは直下のコンパイル済みテストを対象とする。一方、.github/workflows/ci.yml:59-71はcheck成功後、tsconfig.test-render.json:10でtsxをコンパイルし、dist-test/testsの深さ2以上の*.test.jsをloader付きで実行する。対象は通常testではなく後者に含まれる。先行ステップの失敗、runnerや依存関係の問題で実行されない可能性はあるが、常に条件不成立との証拠はないためDにはしない。
- 報告（未検証）: 境界: tests/project-dashboard/render-loader.ts:86-115はAPI client、Next、Reactをshimに置換する。画面のrenderと直接呼び出したhandlerおよびmock fetchを観測しており、実ブラウザ、実サーバ認可、実ネットワークの保証ではない。Aの権限表示はサーバ認可の証明ではない。
- 報告（未検証）: 以下の行番号はすべて tests/project-dashboard/render.integration.test.tsx。単一宣言内のループは別の登録ケースではない。
- 報告（未検証）: 169 A: DashboardとTaskDetailのsectionが空白のない見出しIDを参照するアクセシブルな関連付け。192 A: 未連携adminのみ設定導線を表示し、連携済み、MEMBER、VIEWER、権限なしadminでは非表示。
- 報告（未検証）: 288 A: Task一覧の作成・詳細リンク、検索状態、長いID/タイトル、空状態を同一ケースで確認。337 A: 現在担当のTaskだけをDashboardに出し、一覧には両担当者を出す。361 A: 本人取得失敗時の表示停止と警告。376 A: PROJECT_ADMIN/MEMBER/VIEWERの操作表示と戻るリンク。
- 報告（未検証）: 400 A: サーバ提供概要と未設定時の正直な空表示。414 A: 操作情報欠落時に着手可否を不明とし解除条件を表示、受領を出さない。433 U: Gate種別と確認内容の重複排除はUI表示方針だが、重要性・代替の証拠不足。
- 報告（未検証）: 451 A: Project内依存Taskへのリンクと外部PR不在時のリンク抑制。463 A: Task取得失敗時のエラー・再読込と内容非表示。471 A: サーバ確認済みDraft PRのみURL表示。488 U: 詳細・進行・コメントの順序、操作欄や内部用語の抑制は複合的な画面構成だが重要性の根拠不足。
- 報告（未検証）: 505 A: コメントの表示名、時系列、長文、入力導線。script不在も確認するが、入力にscriptを含めないためXSS耐性は証明しない。541 A: コメント空状態と入力欄。548 U: 空DashboardとTask詳細の多数の非表示およびCSS classを複合確認し、実質的な保護対象・代替が未確定。586 A: コメント読込失敗でもTaskを残して再読込と入力を示す。
- 報告（未検証）: 597 A: 状態別一覧・完了除外、WAITINGの無効操作、再接続とCancel Reviewの理由を検査。650 A: CLI追加判断とRunner再接続の利用者向け復帰手順、内部コード非表示。700 A: CLI_SESSION_STALEとNOTIFICATION_DELIVERY_FAILEDの2入力に対する別々の復帰条件とコード非表示。いずれも1ケース内ループ。
- 報告（未検証）: 734 A: live状態別件数、対象Taskリンク、完了済み除外、長いID、判断・依存情報。786 U: 単一レーンのCSS class、行・リンク・badge数は表示上の判断根拠や同等代替が未確定。817 A: conflict、待機解除条件、依存と操作不能理由をDashboard上で表示し相手IDを隠す。
- 報告（未検証）: 855 U: 一覧カードに意思決定詳細を出さず詳細リンクへ誘導する表示方針の重要性・同等代替が未確定。894 U: 見出し順序、件数と鮮度表示、不要導線の抑制をまとめており、個々の一意性が未確定。
- 報告（未検証）: 925 A: 本人待ちOPEN Gateの件数・表示と完了Gateの除外。948 A: 他者担当・未割当のみの場合の承認0件。959 A: 内部kindをタイトルとして見せず対応Taskタイトルとアクセス可能なリンク名を使う。975 A: DashboardのMap/Evidence/検証メタデータとTask側非表示・内部情報抑制。
- 報告（未検証）: 1021 A: PROJECT_ADMIN/MEMBER/VIEWER各々にactive repositoryの数、branch、分析リンクを表示しdisabledを除外。1045 A: available空、denied、unavailableで別表示し、失敗時だけ再取得、非公開項目と内部理由を隠す。両者ともケース内ループ。
- 報告（未検証）: 1061 A: 閲覧不可Artifactと作成者を表示しない。1080 A: 非空だが全件非表示の集合でlatestへフォールバックせず露出を防ぐ。1097 A: 主集合が空なら表示可能latestを出す。
- 報告（未検証）: 1114 A: 統合確認の対象・Evidence・手動入力を表示し内部状態を抑制。1156 A: stale remote理由を日本語で一度だけ示し内部コードを隠す。1163 A: 非担当者には入力と照合開始を表示しない。1172 A: Map承認の範囲・理由・Evidence・選択肢と不要情報の抑制。1203 A: 一致済みMap承認では変更セットと不一致理由を表示しない。
- 報告（未検証）: 1212 A: B-03 cleanup失敗の安全なmetadata、停止と受領不可、再試行・手順導線を確認。requirements/12-acceptance-scenarios.md:99が安全な表示項目と制限を要求する。ただし禁止文字列がfixtureに注入されていないため機密値の完全なサニタイズは実証しない。1238 A: CANCELING/AVAILABLEの2状態に失敗見出しを誤表示しない。1252 A: Project範囲不一致時にTaskを非表示とし警告・再読込を表示。
- 報告（未検証）: 1262 A: 未解決ロード中のaria-busy付きskeletonとTask情報の非表示。1270 A: 未割当OPEN Gateを管理権限ありadminには示し、権限なしmemberには示さない。
- 報告（未検証）: 1429 A: 5種類の不完全RETURN入力をそれぞれ拒否し書込み0、途中のgetterを読まない短絡も確認。1登録ケース。
- 報告（未検証）: 1469 A ×3: choice=APPROVE、REJECT、RETURN。各ケースは最新Task読込完了前の書込み禁止、同一origin POSTと選択ごとの正確なbody、成功後dialog終了を検査。RETURNは待機中編集では送信済みdraftが変化しないことも確認。
- 報告（未検証）: 1520 A: mock Human Gate書込み失敗時、エラー表示とdialog維持。1567 A ×5: label=approval not required、other approver、missing Gate、missing Gate version、missing callback。各ケースは操作fieldset無効、テキスト編集保持、submitしてもread/writeゼロを検査。
- 報告（未検証）: 1601 A: 未入力・Evidenceなし・actionsなしの送信防止、入力後ready、closed時のform消失。1640 A: 送信中に上記5種類のprops変化とtextarea編集を繰り返しても二重送信せず、当初draft・version・callbackを用いる。props変化は1ケース内ループ。
- 報告（未検証）: 1725 A ×8: stale label=missing approval、change set、base Map、matching、gate、version、approver、status。保留中の最新readがそれぞれ変化して返った場合に書込みゼロ。
- 報告（未検証）: 1748 A: 最新read失敗、続くwrite失敗、再試行成功を通してRETURN入力とchoiceを維持し、同じbodyを再送しdialogを閉じる。実サーバの冪等性は検査しない。
- 報告（未検証）: 1814 A: Project切替時に古い応答を無視し、失敗表示と元Projectへの復帰時の最後の正常値、その後の更新を確認。1861 A: repository refresh失敗時の旧値とエラー維持、loader交換後の成功、明示retryによる新値を確認。
- 報告（未検証）: 1922 A: 直前のdeniedまたはavailable空の2入力でrefresh失敗表示と旧状態を共存させる。1950 A: dashboard未取得時のrepository read抑制、Project切替後の古い失敗無視、dispose後の完了無視。1996 A: 本人情報のloading、空ID、401、正常担当、再取得失敗、担当なしの優先表示と他人・完了Taskの除外。
- 報告（未検証）: 計数: 通常の独立宣言54個とループ内宣言3個（3、5、8ケース）で57宣言・70実行ケース。Aは通常48個＋生成16個=64、Uは通常6個。B/Eとするための同じ入力境界・観測結果・故障を満たす具体的な代替は確定していない。Fに必要な互換性・動的参照の廃止証拠もない。
- 報告（未検証）: CIで実行される可能性と各テストの検出価値は重なりうる別軸。対象宣言にskipや条件付き登録は見当たらないが、コンパイルや実行結果は未確認。coordinator指定baseline 5583733c9cd364f7ea29028c2b09e6de6e3f7992との現在の厳密な一致は検証しておらず、後続変更の有無は未確定。

## Follow-up

- なし
