# audit-auto-analysis-page-and-candidates-dec03 実行Summary

- Task: audit-auto-analysis-page-and-candidates-dec03
- Worker: slot-2
- Attempt: 3dd454eb-0366-4ace-8fd6-5cb705aa11ed
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-02T16:15:44.770Z

## 実行結果

固定版の比較結果。移植元は Control Plane の TS `26d9455`、配布比較版は Rust `81a55d6`。以下の行番号はそれぞれの固定コミット内を指す。

| 条件 | TS `26d9455` | Rust `81a55d6` | 既存試験・記録 |
|---|---|---|---|
| ページ上限と折返し | repository ID 昇順で最大20件。20件なら末尾を cursor にし、次回はその次から読む。20件未満なら cursor を解除し、その次の走査は先頭から。ちょうど20件が末尾なら次回は空ページを読み、さらに次回先頭に戻る。根拠: `src/control-server/analysis/automatic-initial-analysis.ts:182-195` | 同じく ID 昇順、最大20件。末尾 ID より大きい行を読み、20件未満で after を解除する。ちょうど20件の末尾では空ページを経由する。根拠: `crates/awop-control-plane/src/automatic_analysis.rs:17-18,25-41` | 指定された unit test と Rust の同ファイル内試験には、20件境界や折返しを直接検証するケースは確認できなかった。 |
| 1候補の失敗後 | setup の例外・取得不可、開始不可、選択 ID 不一致、principal の例外・欠如は次候補へ。開始結果が失敗でも初期解析 binding がなければ次候補へ進む。binding が存在する場合は切り替えず終了し、開始処理自体の例外も候補ループ外へ伝播する。根拠: TS `:127-180,190-194` | SQL の参加条件を満たさない候補を除外し、ID 不正、利用可能 CLI なし、availability 判定 false は次候補へ。判定が SQL エラーならその repository の処理を終了する。最初の適格候補を選択後、issue が false またはエラーでも同じ処理内で別候補を選び直さない。根拠: Rust `:125-165,168-200,202-251` | TS `tests/unit/automatic-initial-analysis.test.ts:104-125,128-145` は先頭候補の認可拒否・利用不能からの続行、結果不明時の切替禁止、claim 保持・safe stop を確認。Rust の `automatic_analysis.rs:292-455` は単一 Runner の利用条件と消費を確認し、複数候補での失敗後の挙動は確認していない。 |
| 要求を消費 | 既存の初期解析 binding が IN_FLIGHT・ACCEPTED・FAILED なら消費。候補の setup が既存基準 Map または DRAFT_REVIEW を示す場合、あるいは開始結果が STARTED・RESUMABLE の場合も消費する。候補なしや setup を読めない場合は、既存 Map・草案があっても保持する。根拠: TS `:114-128,131-145,162-173` | 同じ委譲状態の binding、CURRENT の repository code graph、DRAFT・SUBMITTED の草案を候補選択前に検出すれば消費する。それ以外は既存 CLAIMED の再利用、適合する PENDING の ACCEPTED 化、新規 ACCEPTED binding の挿入が成功した場合に、要求解除と同一トランザクションで commit する。条件不足や issue の false は保持する。根拠: Rust `:173-200,202-225,239-251,254-284` | TS unit test `:65-114`、Rust 同ファイル `:384-455`。`docs/migrations/rust/2026-11-30-parity/initial-analysis-claim-and-notification.md` は60条件中12条件で TS のみ要求を保持したと記録する。この比較は TS 定期処理と Rust の既存データ判定 SQL を対象とし、Rust 発行処理全体の実測ではない。 |

検証記録 `docs/migrations/rust/2026-11-30-parity/legacy-suite-results.tsv:4,217` は旧 DB 結合1件と旧 unit 7件を成功、`native-test-registration.tsv:36` は Rust の ignored DB 試験を成功と記録している。今回、試験は実行していない。

## 変更Path

- なし

## 検証

- git show 26d9455:src/control-server/analysis/automatic-initial-analysis.ts; git show 81a55d6:crates/awop-control-plane/src/automatic_analysis.rs: 固定コミットの対象実装を読み取り、条件と行番号を照合した。
- 指定範囲内の unit test と parity 記録の読み取り: 既存試験および過去の実行記録を確認。新たな試験実行はしていない。

## Findings

- 報告（未検証）: 観測事実: 既存 Map・草案がある場合、候補や旧 setup 読取権限がないと TS は要求を保持し、Rust は候補選択前に消費する。記録された60条件では12条件がこの差に該当する。
- 報告（未検証）: 未確定: ページ末尾の cursor 行がページ間で削除・無効化された場合の Prisma cursor の実挙動、データの増減を伴う折返し、および両版の20件境界の実 DB での同等性は、指定範囲の既存試験では確認できていない。
- 報告（未検証）: 未確定: Rust の複数候補における availability 判定エラーや選択後の発行失敗を、実 DB で再現した比較は確認できていない。観測した分岐だけで仕様違反とは判定できない。
- 報告（未検証）: 未確定: 既存 Map・草案を発見した予約をいつ解除すべきかは、parity 記録上、要件で指定されていない。保存フラグの差をもって一方の不具合とは確定できない。

## Follow-up

- 必要なら、専用テスト DB で20件・21件・末尾行変更と複数候補の失敗条件を両固定版で比較し、期待する予約解除時点を要件側で判断する。
