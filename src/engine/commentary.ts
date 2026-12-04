import type {
  AppLanguage,
  Club,
  CommentarySituationTag,
  MatchEvent,
} from './types';

function pickVariant<T>(items: T[], variant = 0): T {
  const idx = Math.abs(Math.floor(variant)) % items.length;
  return items[idx];
}

export function computeGoalSituationTag(
  minute: number,
  isHomeScoring: boolean,
  newHomeGoals: number,
  newAwayGoals: number,
  isPenalty = false
): CommentarySituationTag {
  if (isPenalty) return 'penalty-goal';
  const prevHome = isHomeScoring ? newHomeGoals - 1 : newHomeGoals;
  const prevAway = isHomeScoring ? newAwayGoals : newAwayGoals - 1;
  const totalGoals = newHomeGoals + newAwayGoals;

  if (totalGoals === 1) return 'opener';
  if (newHomeGoals === newAwayGoals) return 'equalizer';

  const scorerWasLevel = prevHome === prevAway;
  const scorerTookLead = isHomeScoring ? newHomeGoals > newAwayGoals : newAwayGoals > newHomeGoals;

  if (scorerTookLead && minute >= 80) return 'late-winner';
  if (scorerTookLead && scorerWasLevel) return 'go-ahead';
  return 'extend';
}

export function buildBroadcastCommentaryLine(
  event: MatchEvent,
  homeClub: Club,
  awayClub: Club,
  lang: AppLanguage = 'en'
): string {
  const isHome = event.teamId === homeClub.id;
  const team = isHome ? homeClub : awayClub;
  const opp = isHome ? awayClub : homeClub;
  const teamName = team.shortName;
  const player = event.playerName ?? teamName;
  const assist = event.assistName;
  const gk = event.gkName ?? opp.squad[0]?.name ?? (lang === 'fa' ? 'دروازه‌بان' : 'the goalkeeper');
  const subOut = event.subOutName ?? (lang === 'fa' ? 'بازیکن تعویضی' : 'a teammate');
  const variant = event.variant ?? event.minute;
  const scoreH = event.scoreHome ?? 0;
  const scoreA = event.scoreAway ?? 0;

  if (lang === 'fa') {
    switch (event.type) {
      case 'kickoff':
        return pickVariant(
          [
            `سوت آغاز بازی در ${homeClub.stadium}! نبرد تماشایی ${homeClub.name} و ${awayClub.name} همین الان شروع شد.`,
            `بازی در ${homeClub.stadium} کلید خورد! هر دو تیم با انگیزه بالا دنبال سه امتیاز کامل هستند.`,
            `و سوت داور به صدا درآمد؛ ${homeClub.name} میزبان ${awayClub.name} در شب حساس فوتبال.`,
          ],
          variant
        );

      case 'goal': {
        if (event.situationTag === 'penalty-goal' || event.goalOrigin === 'penalty') {
          return pickVariant(
            [
              `توی دروازه! گل از روی نقطه پنالتی! ${player} با خونسردی توپ را به گوشه دروازه حریف می‌فرستد!`,
              `گل برای ${teamName}! ${player} دروازه‌بان را فریب می‌دهد و ضربه پنالتی را با قدرت تبدیل به گل می‌کند!`,
              `چه ضربه بی‌نقصی! ${player} از روی نقطه پنالتی تور دروازه حریف را به لرزه درمی‌آورد!`,
            ],
            variant
          );
        }
        if (event.goalOrigin === 'direct-freekick') {
          return pickVariant(
            [
              `چه ضربه ایستگاهی تماشایی! ${player} از روی ضربه آزاد مستقیم توپ را به کنج دروازه می‌فرستد!`,
              `گل مستقیم از ضربه آزاد! شوت کات‌دار ${player} از دیوار دفاعی رد می‌شود و برای ${teamName} گل می‌شود!`,
            ],
            variant
          );
        }
        if (event.goalOrigin === 'rebound') {
          return pickVariant(
            [
              `روی ریباند! ${player} سریع‌تر از همه به توپ برگشتی می‌رسد و آن را به تور می‌چسباند!`,
              `توی دروازه! ${player} توپ برگشتی درون محوطه را بدون معطلی تبدیل به گل برای ${teamName} می‌کند!`,
            ],
            variant
          );
        }
        if (event.goalOrigin === 'own-goal') {
          return pickVariant(
            [
              `توپ با برخورد به مدافع تغییر مسیر داد و وارد دروازه شد؛ گل به سود ${teamName} با فشار ${player}!`,
              `گل برای ${teamName}! ارسال تند ${player} پس از برخورد تصادفی به مدافع حریف به تور دروازه نشست!`,
            ],
            variant
          );
        }
        if (event.situationTag === 'late-winner') {
          return assist
            ? pickVariant(
                [
                  `باورنکردنیه! گل دقایق پایانی! پاس طلایی ${assist} و ضربه مرگبار ${player} ورزشگاه را منفجر می‌کند!`,
                  `توی دروازه در دقیقه ${event.minute}! ${assist} توپ را روی پای ${player} می‌گذارد و ${teamName} پیش می‌افتد!`,
                ],
                variant
              )
            : pickVariant(
                [
                  `باورنکردنیه! گل در دقایق پایانی! ${player} ورزشگاه را منفجر می‌کند و ${teamName} را پیش می‌اندازد!`,
                  `توی دروازه در دقیقه ${event.minute}! ${player} قهرمان لحظات پایانی برای ${teamName} می‌شود!`,
                  `چه درام بزرگی! ضربه مرگبار ${player} در دقایق آخر می‌تواند سرنوشت بازی را به سود ${teamName} تمام کند!`,
                ],
                variant
              );
        }
        if (event.situationTag === 'equalizer') {
          return assist
            ? pickVariant(
                [
                  `گل تساوی! پاس دقیق ${assist} و ضربه تمام‌کننده ${player} حساب کار را برای ${teamName} برابر می‌کند!`,
                  `توی دروازه! همکاری سریع ${assist} و ${player} بازی را به تساوی می‌کشاند!`,
                ],
                variant
              )
            : pickVariant(
                [
                  `گل تساوی! ${player} حساب کار را برابر می‌کند و ${teamName} دوباره به بازی برمی‌گردد!`,
                  `توی دروازه! واکنش سریع از ${teamName}! ${player} با ضربه‌ای تماشایی بازی را به تساوی می‌کشاند!`,
                  `گل! درست در لحظه‌ای که لازم بود، ${player} قفل دروازه را می‌شکند و نتیجه برابر می‌شود!`,
                ],
                variant
              );
        }
        if (event.situationTag === 'opener') {
          return assist
            ? pickVariant(
                [
                  `گل اول بازی! پاس دیدنی ${assist} و ضربه تمام‌کننده ${player} برای ${teamName}!`,
                  `توی دروازه! قفل بازی با همکاری ${assist} و تمام‌کنندگی بی‌نقص ${player} باز می‌شود!`,
                ],
                variant
              )
            : pickVariant(
                [
                  `توی دروازه! گل نخست برای ${teamName}! ${player} با ضربه‌ای دقیق دروازه حریف را باز می‌کند!`,
                  `چه شروعی! ${player} با شوتی غیرقابل مهار نخستین گل مسابقه را به نام ${teamName} ثبت می‌کند!`,
                ],
                variant
              );
        }
        return assist
          ? pickVariant(
              [
                `گلللل برای ${teamName}! حرکت هماهنگ تیمی؛ ${assist} توپ را می‌فرستد و ${player} با ظرافت تمام می‌کند!`,
                `چه گلی! ارسال دقیق ${assist} روی پای ${player} می‌نشیند و توپ به طاق دروازه می‌چسبد!`,
                `ضربه تمام‌کننده از ${player}! پاس در عمق تماشایی ${assist} خط دفاعی حریف را شکافت!`,
              ],
              variant
            )
          : pickVariant(
              [
                `گلللل! شوت سنگین و مهارنشدنی از ${player} به گوشه دروازه برای ${teamName}!`,
                `فوق‌العاده از ${player}! خودش فضای شوت را می‌سازد و تور دروازه را می‌لرزاند!`,
                `توی دروازه! ${player} بدون معطلی شلیک می‌کند و یک گل زیبا برای ${teamName} به ثمر می‌رساند!`,
              ],
              variant
            );
      }

      case 'save':
        if (event.situationTag === 'penalty-save') {
          return pickVariant(
            [
              `مهار فوق‌العاده! ${gk} جهت توپ را می‌خواند و پنالتی ${player} را می‌گیرد!`,
              `چه واکنشی از ${gk}! شیرجه تماشایی دروازه‌بان مانع از گل شدن پنالتی ${player} می‌شود!`,
            ],
            variant
          );
        }
        return pickVariant(
          [
            `عجب واکنشی از ${gk}! با نوک انگشتان شوت خطرناک ${player} را دفع می‌کند!`,
            `مهار تماشایی ${gk}! در موقعیتی تک‌به‌تک دروازه تیمش را نجات می‌دهد!`,
            `توپ را به اوت می‌فرستد! ${gk} اجازه نمی‌دهد ضربه محکم ${player} وارد دروازه شود!`,
            `یک سیو نجات‌بخش دیگر از ${gk} در برابر شوت سرکش ${player}!`,
          ],
          variant
        );

      case 'woodwork':
        return pickVariant(
          [
            `به تیر دروازه خورد! شوت ${player} با بدشانسی به تیر افقی می‌کوبد!`,
            `وااای که چه نزدیک بود! ضربه ${player} تیر عمودی دروازه را به لرزه درآورد!`,
            `تیر دروازه مانع گل شدن توپ ${player} شد؛ میلی‌متری از خط عبور نکرد!`,
          ],
          variant
        );

      case 'miss':
        return pickVariant(
          [
            `فرصت خوب برای ${teamName} از دست رفت؛ ضربه ${player} با اختلاف کم از کنار دروازه به بیرون رفت.`,
            `${player} پشت محوطه صاحب توپ شد اما شوتش از بالای دروازه عبور کرد.`,
            `حیف شد برای ${teamName}! ${player} تحت فشار مدافعان نتوانست ضربه‌اش را در چارچوب بزند.`,
            `موقعیت سریع برای ${teamName}، ولی شوت پایانی ${player} راهی به چارچوب پیدا نکرد.`,
          ],
          variant
        );

      case 'penalty':
        return pickVariant(
          [
            `پنالتی! داور بلافاصله نقطه پنالتی را به سود ${teamName} نشان می‌دهد!`,
            `خطای مسلم داخل محوطه جریمه! یک ضربه پنالتی حساس برای ${teamName}!`,
            `سوت داور و پنالتی برای ${teamName}؛ استادیوم در اوج هیجان و سکوت نفس‌گیر است!`,
          ],
          variant
        );

      case 'yellow':
        return pickVariant(
          [
            `کارت زرد برای ${player} (${teamName}) به دلیل خطای تاکتیکی در میانه میدان.`,
            `داور دست به جیب می‌برد؛ ${player} با کارت زرد جریمه می‌شود.`,
            `تکل دیرهنگام از ${player} و کارت زرد بی‌تردید از سوی داور مسابقه.`,
          ],
          variant
        );

      case 'red':
        if (event.situationTag === 'second-yellow') {
          return `کارت زرد دوم و اخراج! ${player} (${teamName}) زمین بازی را ترک می‌کند!`;
        }
        if (event.situationTag === 'professional-foul') {
          return `کارت قرمز مستقیم برای ${player} (${teamName}) به‌خاطر خطای آخرین نفر و جلوگیری از موقعیت مسلم گل!`;
        }
        return `کارت قرمز مستقیم! تکل خطرناک ${player} (${teamName}) داور را ناچار به اخراج کرد!`;

      case 'var':
        if (event.situationTag === 'var-goal-overturned') {
          return `بازبینی VAR! گل ${teamName} مردود اعلام شد — جنجال بزرگ در ورزشگاه!`;
        }
        if (event.situationTag === 'var-penalty-awarded') {
          return `دخالت VAR! داور پس از تماشای صحنه، نقطه پنالتی را به سود ${teamName} نشان می‌دهد!`;
        }
        if (event.situationTag === 'var-penalty-cancelled') {
          return `تصمیم VAR: پنالتی اعلام‌شده لغو شد و بازی با دراپ‌بال ادامه پیدا می‌کند!`;
        }
        if (event.situationTag === 'var-red-card') {
          return `پس از بازبینی VAR، داور کارت قرمز مستقیم را مقابل ${player} بالا می‌برد!`;
        }
        return `توقف کوتاه برای بررسی صحنه مشکوک در اتاق VAR — تصمیم اولیه داور تایید شد.`;

      case 'offside':
        return pickVariant(
          [
            `پرچم کمک‌داور بالا رفت؛ ${player} (${teamName}) در موقعیت آفساید قرار داشت.`,
            `آفساید میلی‌متری علیه ${player}؛ حمله سریع ${teamName} متوقف شد.`,
          ],
          variant
        );

      case 'handball':
        return pickVariant(
          [
            `سوت داور به نشانه خطای هند! ${player} توپ را با دست لمس کرد.`,
            `خطای هند در برخورد نزدیک محوطه از ${player} (${teamName}).`,
          ],
          variant
        );

      case 'injury':
        return `نگرانی برای کادر پزشکی ${teamName}: ${player} دچار مصدومیت شد و نیاز به مداوا دارد.`;

      case 'corner':
        return pickVariant(
          [
            `ضربه کرنر برای ${teamName} پس از برخورد توپ به مدافع حریف.`,
            `${teamName} کرنر می‌گیرد؛ بازیکنان قدبلند به محوطه جریمه می‌آیند.`,
            `کرنر خطرناک برای ${teamName} روی ارسال از جناحین.`,
          ],
          variant
        );

      case 'freekick':
        return pickVariant(
          [
            `ضربه آزاد خطرناک برای ${teamName} پس از خطا روی ${player} در نزدیکی محوطه.`,
            `خطا پشت محوطه جریمه؛ ${player} یک ضربه ایستگاهی عالی برای ${teamName} می‌گیرد.`,
            `موقعیت ضربه آزاد مستقیم برای ${teamName}؛ دیوار دفاعی شکل می‌گیرد.`,
          ],
          variant
        );

      case 'tackle':
        return pickVariant(
          [
            `تکل تمیز و به‌موقع از ${player}! توپ را به زیبایی برای ${teamName} پس می‌گیرد.`,
            `دخالت نجات‌بخش ${player} ضدحمله خطرناک حریف را در نطفه خفه می‌کند.`,
            `نبرد تن‌به‌تن در خط دفاع و پیروزی قاطع ${player} با یک تکل دقیق!`,
          ],
          variant
        );

      case 'pass':
        return pickVariant(
          [
            `گردش توپ تماشایی از بازیکنان ${teamName} با محوریت ${player} در میانه زمین.`,
            `${teamName} با پاس‌های سریع تک‌ضرب از روی پرس حریف عبور می‌کند؛ بازی‌سازی عالی از ${player}.`,
            `مالکیت توپ هوشمندانه برای ${teamName}؛ ${player} ریتم بازی را کنترل می‌کند.`,
          ],
          variant
        );

      case 'substitution':
        return pickVariant(
          [
            `تعویض برای ${teamName}: ${player} با نفسی تازه به جای ${subOut} وارد زمین می‌شود.`,
            `تغییر تاکتیکی از کنار خط؛ ${player} جایگزین ${subOut} در ترکیب ${teamName} می‌شود.`,
          ],
          variant
        );

      case 'halftime':
        if (event.minute === 90) {
          return `پایان ۹۰ دقیقه با نتیجه ${scoreH} بر ${scoreA} — بازی به وقت‌های اضافه کشیده شد!`;
        }
        if (event.minute === 105) {
          return `پایان نیمه نخست وقت اضافه: ${homeClub.shortName} ${scoreH} - ${scoreA} ${awayClub.shortName}.`;
        }
        return pickVariant(
          [
            `سوت پایان نیمه نخست: ${homeClub.shortName} ${scoreH} - ${scoreA} ${awayClub.shortName}.`,
            `پایان ۴۵ دقیقه اول در ${homeClub.stadium} با نتیجه ${scoreH} بر ${scoreA}.`,
          ],
          variant
        );

      case 'fulltime':
        if (event.situationTag === 'penalty-goal' && event.playerName) {
          return `پایان ضربات پنالتی! ${event.playerName} (${scoreH}-${scoreA}${event.gkName ? ` · پنالتی ${event.gkName}` : ''}) پیروز نبرد دراماتیک شد!`;
        }
        if (event.minute >= 120) {
          if (scoreH > scoreA) {
            return `پایان وقت اضافه! پیروزی دراماتیک ${homeClub.name} با نتیجه ${scoreH} بر ${scoreA}!`;
          }
          if (scoreA > scoreH) {
            return `پایان وقت اضافه! پیروزی فراموش‌نشدنی ${awayClub.name} با نتیجه ${scoreA} بر ${scoreH}!`;
          }
        }
        if (scoreH > scoreA) {
          return `سوت پایان مسابقه! پیروزی ${homeClub.name} با نتیجه ${scoreH} بر ${scoreA} در مقابل ${awayClub.name}!`;
        }
        if (scoreA > scoreH) {
          return `سوت پایان! برد بزرگ خارج از خانه برای ${awayClub.name} با نتیجه ${scoreA} بر ${scoreH}!`;
        }
        return `پایان بازی با تساوی ${scoreH} بر ${scoreA}؛ تقسیم امتیازها میان ${homeClub.name} و ${awayClub.name}.`;
    }
  }

  // English dynamic broadcast commentary
  switch (event.type) {
    case 'kickoff':
      return pickVariant(
        [
          `Underway at ${homeClub.stadium}! ${homeClub.name} versus ${awayClub.name} is live!`,
          `The referee blows the whistle and we're off at ${homeClub.stadium} — huge ninety minutes ahead!`,
          `Kick-off! High energy under the lights as ${homeClub.name} host ${awayClub.name}.`,
        ],
        variant
      );

    case 'goal': {
      if (event.situationTag === 'penalty-goal' || event.goalOrigin === 'penalty') {
        return pickVariant(
          [
            `GOAL! Ice in the veins! ${player} sends the keeper the wrong way from the spot for ${teamName}!`,
            `BURIED IT! ${player} steps up and hammers the penalty home for ${teamName}!`,
            `SCORES! Unstoppable spot-kick by ${player} into the bottom corner!`,
          ],
          variant
        );
      }
      if (event.goalOrigin === 'direct-freekick') {
        return pickVariant(
          [
            `WHAT A FREE KICK! ${player} whips it over the wall and into the top corner for ${teamName}!`,
            `SET-PIECE PERFECTION! ${player} curls a direct free kick beyond the keeper!`,
          ],
          variant
        );
      }
      if (event.goalOrigin === 'rebound') {
        return pickVariant(
          [
            `POACHER'S INSTINCT! ${player} reacts quickest to the loose rebound and tucks it away for ${teamName}!`,
            `GOAL ON THE REBOUND! ${player} pounces inside the six-yard box and fires home!`,
          ],
          variant
        );
      }
      if (event.goalOrigin === 'own-goal') {
        return pickVariant(
          [
            `DEFLECTED IN! ${player}'s fierce delivery takes a wicked deflection off a defender and spins into the net for ${teamName}!`,
            `UNFORTUNATE DEFLECTION! Pressure from ${player} forces the ball over the line for ${teamName}!`,
          ],
          variant
        );
      }
      if (event.situationTag === 'late-winner') {
        return assist
          ? pickVariant(
              [
                `OH, SCENES AT THE ${event.minute}TH MINUTE! ${assist} picks out ${player} to fire ${teamName} in front right at the death!`,
                `UNBELIEVABLE DRAMA! ${assist} slides the ball across and ${player} lashes it home late on for ${teamName}!`,
              ],
              variant
            )
          : pickVariant(
              [
                `OH, SCENES AT THE ${event.minute}TH MINUTE! ${player} fires ${teamName} in front right at the death!`,
                `UNBELIEVABLE DRAMA! ${player} lashes it home late on — ${teamName} might just have won it!`,
                `STOPPAGE-TIME MAGIC! ${player} sends the ${teamName} supporters into pure delirium!`,
              ],
              variant
            );
      }
      if (event.situationTag === 'equalizer') {
        return assist
          ? pickVariant(
              [
                `EQUALIZER! ${assist} tees up ${player} to drag ${teamName} right back into this match!`,
                `ALL SQUARE! Brilliant delivery from ${assist} and ${player} levels it for ${teamName}!`,
              ],
              variant
            )
          : pickVariant(
              [
                `EQUALIZER! ${player} drags ${teamName} right back into this match with a fierce strike!`,
                `ALL SQUARE! ${player} rises to the moment and levels the score for ${teamName}!`,
                `GOAL! What a response from ${teamName}! ${player} makes no mistake and restores parity!`,
              ],
              variant
            );
      }
      if (event.situationTag === 'opener') {
        return assist
          ? pickVariant(
              [
                `FIRST BLOOD! ${assist} carves open the defense and ${player} sweeps it home for ${teamName}!`,
                `BREAKTHROUGH! Stunning link-up from ${assist} to ${player} — ${teamName} draw first blood!`,
              ],
              variant
            )
          : pickVariant(
              [
                `GOAL! ${player} breaks the deadlock with a thunderous finish for ${teamName}!`,
                `IT'S IN! ${player} opens the scoring for ${teamName} — what a strike!`,
              ],
              variant
            );
      }
      return assist
        ? pickVariant(
            [
              `GOAL! Silk and steel from ${teamName}! ${assist} threads the needle and ${player} finishes clinically!`,
              `WHAT A MOVE! ${assist} puts it on a plate and ${player} rifles it past the keeper!`,
              `INTO THE TOP CORNER! ${player} converts after an exquisite final pass by ${assist}!`,
            ],
            variant
          )
        : pickVariant(
            [
              `GOAL! ${player} unleashes a rocket into the net for ${teamName}!`,
              `CLINICAL! ${player} creates half a yard of space and buries it for ${teamName}!`,
              `BACK OF THE NET! Brilliant individual finish from ${player} to delight ${teamName}!`,
            ],
            variant
          );
    }

    case 'save':
      if (event.situationTag === 'penalty-save') {
        return pickVariant(
          [
            `SAVED! ${gk} guesses brilliantly and palms away ${player}'s penalty!`,
            `HEROICS FROM ${gk.toUpperCase()}! Denies ${player} from twelve yards!`,
          ],
          variant
        );
      }
      return pickVariant(
        [
          `WHAT A SAVE! ${gk} flies across goal to tip ${player}'s fierce strike away!`,
          `OUTSTANDING STOP! ${gk} stands tall to deny ${player} from close range!`,
          `Fingertip brilliance from ${gk}! Somehow keeps ${player}'s shot out of the top corner!`,
          `Huge reflex stop by ${gk} to frustrate ${player} inside the box!`,
        ],
        variant
      );

    case 'woodwork':
      return pickVariant(
        [
          `OFF THE CROSSBAR! ${player} unleashes a venomous drive that shakes the frame of the goal!`,
          `INCHES AWAY! ${player} rattles the upright — the woodwork saves ${opp.shortName}!`,
          `SO CLOSE! ${player}'s curling strike cannoned off the post!`,
        ],
        variant
      );

    case 'miss':
      return pickVariant(
        [
          `Big opening for ${teamName}, but ${player} drags the effort just wide of the far post.`,
          `${player} finds a pocket of space outside the area, though the shot sails over the bar.`,
          `A half-chance goes begging for ${teamName} as ${player} skews the volley high.`,
          `${teamName} carve forward with pace, only for ${player} to pull the final shot wide.`,
        ],
        variant
      );

    case 'penalty':
      return pickVariant(
        [
          `PENALTY! The referee points straight to the spot — huge chance for ${teamName}!`,
          `SPOT-KICK AWARDED! Reckless challenge in the box and ${teamName} have a penalty!`,
          `PENALTY TO ${teamName.toUpperCase()}! The whole stadium holds its breath!`,
        ],
        variant
      );

    case 'yellow':
      return pickVariant(
        [
          `Yellow card for ${player} (${teamName}) after halting a dangerous break.`,
          `Into the referee's book goes ${player} for a late sliding challenge.`,
          `Booking for ${player} (${teamName}) — the official had no hesitation there.`,
        ],
        variant
      );

    case 'red':
      if (event.situationTag === 'second-yellow') {
        return `SECOND YELLOW — RED CARD! ${player} (${teamName}) is sent off!`;
      }
      if (event.situationTag === 'professional-foul') {
        return `STRAIGHT RED! ${player} (${teamName}) hauled down the last runner — denial of a clear goalscoring opportunity!`;
      }
      return `STRAIGHT RED CARD! Reckless, dangerous lunge by ${player} (${teamName}) leaves the referee no choice!`;

    case 'var':
      if (event.situationTag === 'var-goal-overturned') {
        return `VAR INTERVENTION! Goal for ${teamName} RULED OUT after video review — furious protests!`;
      }
      if (event.situationTag === 'var-penalty-awarded') {
        return `VAR PENALTY! After checking the pitchside monitor, the referee points to the spot for ${teamName}!`;
      }
      if (event.situationTag === 'var-penalty-cancelled') {
        return `VAR OVERTURN! The penalty award is rescinded following video review!`;
      }
      if (event.situationTag === 'var-red-card') {
        return `VAR UPGRADE! The yellow is overturned — straight RED CARD shown to ${player}!`;
      }
      return `Brief VAR check completed — the referee's on-field decision stands.`;

    case 'offside':
      return pickVariant(
        [
          `Flag goes up! ${player} (${teamName}) strayed just offside behind the backline.`,
          `Tight offside call cuts short ${teamName}'s attack — ${player} went a fraction early.`,
        ],
        variant
      );

    case 'handball':
      return pickVariant(
        [
          `Whistle blown for handball! The ball struck ${player}'s outstretched arm.`,
          `Handball called against ${player} (${teamName}) as play is pulled back.`,
        ],
        variant
      );

    case 'injury':
      return `Injury worry for ${teamName}: ${player} pulls up gingerly and signals to the medical bench.`;

    case 'corner':
      return pickVariant(
        [
          `Corner kick won by ${teamName}; the tall defenders push forward into the box.`,
          `${teamName} earn a set-piece corner after that heavy deflection.`,
          `Another corner for ${teamName} as pressure mounts around the penalty area.`,
        ],
        variant
      );

    case 'freekick':
      return pickVariant(
        [
          `Dangerous free kick won by ${player} just outside the eighteen-yard box.`,
          `Foul right on the edge of the area — ${teamName} line up a tempting free kick.`,
          `${player} draws the foul in shooting territory; the defensive wall gets set.`,
        ],
        variant
      );

    case 'tackle':
      return pickVariant(
        [
          `Timed to perfection! ${player} wins possession back cleanly for ${teamName}.`,
          `Crucial recovery tackle by ${player} shuts down the counter-attack!`,
          `Superb defensive reading from ${player} to dispossess the runner cleanly.`,
        ],
        variant
      );

    case 'pass':
      return pickVariant(
        [
          `${teamName} zip crisp one-touch passes through midfield with ${player} pulling the strings.`,
          `Composed build-up from ${teamName}; ${player} switches play cleanly to stretch the defense.`,
          `Smooth possession spell for ${teamName} orchestrated by ${player}.`,
        ],
        variant
      );

    case 'substitution':
      return pickVariant(
        [
          `Fresh legs for ${teamName}: ${player} comes on to replace ${subOut}.`,
          `Tactical switch by ${teamName} — ${player} enters for ${subOut}.`,
        ],
        variant
      );

    case 'halftime':
      if (event.minute === 90) {
        return `90 minutes complete (${homeClub.shortName} ${scoreH} - ${scoreA} ${awayClub.shortName}) — Extra Time is underway!`;
      }
      if (event.minute === 105) {
        return `End of Extra Time first half: ${homeClub.shortName} ${scoreH} - ${scoreA} ${awayClub.shortName}. Fifteen minutes left!`;
      }
      return pickVariant(
        [
          `Half-time whistle at ${homeClub.stadium}: ${homeClub.shortName} ${scoreH} - ${scoreA} ${awayClub.shortName}.`,
          `That brings the first half to a close — ${homeClub.shortName} ${scoreH}, ${awayClub.shortName} ${scoreA}.`,
        ],
        variant
      );

    case 'fulltime':
      if (event.situationTag === 'penalty-goal' && event.playerName) {
        return `PENALTY SHOOTOUT WINNERS! ${event.playerName} triumph after dramatic spot-kicks (${scoreH}-${scoreA}${event.gkName ? `, ${event.gkName} on pens` : ''})!`;
      }
      if (event.minute >= 120) {
        if (scoreH > scoreA) {
          return `Full-time after Extra Time! ${homeClub.name} prevail ${scoreH}-${scoreA}!`;
        }
        if (scoreA > scoreH) {
          return `Full-time after Extra Time! ${awayClub.name} claim a thrilling ${scoreA}-${scoreH} victory!`;
        }
      }
      if (scoreH > scoreA) {
        return `Full-time! ${homeClub.name} triumph ${scoreH}-${scoreA} at ${homeClub.stadium}!`;
      }
      if (scoreA > scoreH) {
        return `Full-time! Clinical away victory for ${awayClub.name} by ${scoreA}-${scoreH}!`;
      }
      return `Full-time whistle! It finishes ${scoreH}-${scoreA} between ${homeClub.name} and ${awayClub.name}.`;
  }
}

export function buildSpokenCommentaryLine(
  event: MatchEvent,
  homeClub: Club,
  awayClub: Club,
  lang: AppLanguage = 'en'
): string {
  const isHome = event.teamId === homeClub.id;
  const team = isHome ? homeClub : awayClub;
  const player = event.playerName ?? team.name;
  const gk = event.gkName ?? (isHome ? awayClub : homeClub).squad[0]?.name ?? '';
  const variant = event.variant ?? event.minute;
  const scoreH = event.scoreHome ?? 0;
  const scoreA = event.scoreAway ?? 0;

  if (lang === 'fa') {
    switch (event.type) {
      case 'kickoff':
        return `بازی ${homeClub.name} و ${awayClub.name} آغاز شد!`;
      case 'goal':
        if (event.situationTag === 'late-winner') {
          return `توی دروازه! گل سرنوشت‌ساز از ${player} برای ${team.name}! ورزشگاه منفجر شد!`;
        }
        if (event.situationTag === 'equalizer') {
          return `گل تساوی! ${player} برای ${team.name} کار را به تعادل کشاند!`;
        }
        return pickVariant(
          [
            `گللل! توی دروازه! ${player} برای ${team.name} گلزنی می‌کند!`,
            `چه گلی می‌زنه ${player}! یک ضربه فوق‌العاده برای ${team.name}!`,
            `توی دروازه برای ${team.name}! تمام‌کنندگی بی‌نقص از ${player}!`,
          ],
          variant
        );
      case 'save':
        return gk
          ? `چه مهار فوق‌العاده‌ای از ${gk}! شوت ${player} را نجات داد!`
          : `چه مهار تماشایی از دروازه‌بان!`;
      case 'woodwork':
        return `به تیر دروازه خورد! ${player} تا یک قدمی گل پیش رفت!`;
      case 'miss':
        return `فرصت خطرناک برای ${team.name} از دست رفت؛ ضربه ${player} به بیرون رفت.`;
      case 'penalty':
        return `پنالتی برای ${team.name}! چه لحظه حساسی در بازی!`;
      case 'yellow':
        return `کارت زرد برای ${player}!`;
      case 'corner':
        return `ضربه کرنر برای ${team.name}؛ بازیکنان به محوطه جریمه می‌آیند.`;
      case 'freekick':
        return `ضربه آزاد خطرناک برای ${team.name} پشت محوطه جریمه.`;
      case 'tackle':
        return `تکل عالی و به‌موقع از ${player}!`;
      case 'pass':
        return `گردش توپ منظم از ${team.name} با محوریت ${player}.`;
      case 'fulltime':
        if (scoreH > scoreA) return `سوت پایان! پیروزی ${homeClub.name} با نتیجه ${scoreH} بر ${scoreA}!`;
        if (scoreA > scoreH) return `پایان بازی! برد ارزشمند ${awayClub.name} در خارج از خانه!`;
        return `پایان بازی با تساوی ${scoreH} بر ${scoreA}!`;
      default:
        return '';
    }
  }

  switch (event.type) {
    case 'kickoff':
      return `And we are underway at ${homeClub.stadium}. ${homeClub.name} against ${awayClub.name}!`;
    case 'goal':
      if (event.situationTag === 'late-winner') {
        return `It's in! Late drama! ${player} scores for ${team.name} right at the death!`;
      }
      if (event.situationTag === 'equalizer') {
        return `Goal! Equalizer from ${player}. ${team.name} are right back in it!`;
      }
      return pickVariant(
        [
          `Goal! Brilliant strike by ${player} for ${team.name}!`,
          `It's in the net! ${player} fires home for ${team.name}!`,
          `What a finish! ${player} puts it away for ${team.name}!`,
        ],
        variant
      );
    case 'save':
      return gk
        ? `What a save by ${gk}! Keeps ${player} out brilliantly!`
        : `Magnificent fingertip save by the goalkeeper!`;
    case 'woodwork':
      return `Off the woodwork! ${player} comes inches away!`;
    case 'miss':
      return `Close! ${player} drags the shot just wide for ${team.name}.`;
    case 'penalty':
      return `Penalty kick awarded to ${team.name}! Huge moment in this match!`;
    case 'yellow':
      return `Yellow card shown to ${player}.`;
    case 'corner':
      return `Corner kick won by ${team.name}; players crowd the penalty area.`;
    case 'freekick':
      return `Dangerous free kick for ${team.name}, right on the edge of the box.`;
    case 'tackle':
      return `Superb recovery tackle from ${player}!`;
    case 'pass':
      return `Composed passing move from ${team.name}, with ${player} dictating the tempo.`;
    case 'fulltime':
      if (scoreH > scoreA) {
        return `Full time! ${homeClub.name} win ${scoreH} to ${scoreA}!`;
      }
      if (scoreA > scoreH) {
        return `Full time! Huge away victory for ${awayClub.name}!`;
      }
      return `Full time! It ends ${scoreH} all!`;
    default:
      return '';
  }
}
