const nodemailer = require('nodemailer');

const isProd = process.env.NODE_ENV === 'production';

// Addresses (override with SMTP_FROM / SMTP_TO / SMTP_REPLY_TO in Vercel).
// One address for everything: mail is sent from info@, replies and team notifications go to info@.
const FROM_ADDRESS = process.env.SMTP_FROM || '"HW Move" <info@hwmove.com>';
const TEAM_ADDRESS = process.env.SMTP_TO || 'info@hwmove.com';
const REPLY_TO_ADDRESS = process.env.SMTP_REPLY_TO || 'info@hwmove.com';

// Basit ve güvenli HTML escape fonksiyonu
const escapeHtml = (value) => {
    if (value === undefined || value === null) return '';
    const str = typeof value === 'string' ? value : (typeof value === 'number' ? String(value) : '');
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
};

// Transporter oluştur
const createTransporter = () => {
    // Eğer SMTP ayarları eksikse, ethereal (test) servisi veya console.log fallback kullanılabilir
    // Şimdilik .env'den okuyacak şekilde yapılandırıyoruz
    if (!process.env.SMTP_HOST) {
        console.warn('⚠️ SMTP ayarları eksik! Mailler gönderilmeyecek, sadece loglanacak.');
        return null;
    }

    return nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT || 587,
        secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
        },
        tls: {
            // Always verify the SMTP server certificate. Set SMTP_ALLOW_INSECURE_TLS=true only for a local test server.
            rejectUnauthorized: process.env.SMTP_ALLOW_INSECURE_TLS !== 'true'
        }
    });
};

const transporter = createTransporter();

// Auto-reply templates based on language
const getTexts = (lang) => {
    const language = (lang || 'en').split('-')[0].toLowerCase();

    const texts = {
        tr: {
            contactSubject: 'Mesajınız Alındı - HW Move',
            contactBody: 'Mesajınız bize ulaştı. Ekibimiz iletişim formunuzu inceleyip en kısa sürede size dönüş yapacaktır.',
            franchiseSubject: 'Bayilik Başvurunuz Alındı - HW Move',
            franchiseBody: 'Bayilik başvurunuz bize ulaştı. Başvurunuz ilgili departmanımız tarafından değerlendirilecek ve en kısa sürede sizinle iletişime geçilecektir.',
            reservationSubject: (no) => `Rezervasyon Onayı - ${no}`,
            greeting: (name) => `Sayın ${name},`,
            reservationIntro: 'Rezervasyonunuz başarıyla alınmıştır. Aşağıda rezervasyon detaylarınızı bulabilirsiniz.',
            labels: {
                reservationNumber: 'Rezervasyon No:',
                car: 'Araç:',
                pickup: 'Alış:',
                dropoff: 'İade:',
                location: 'Lokasyon:',
                totalPrice: 'Toplam Fiyat:',
                paymentAmount: 'Ödenecek Tutar:',
                footer: 'Bizi tercih ettiğiniz için teşekkür ederiz.',
                team: 'HW Move Ekibi'
            }
        },
        de: {
            contactSubject: 'Nachricht Erhalten - HW Move',
            contactBody: 'Wir haben Ihre Nachricht erhalten. Unser Team wird Ihr Kontaktformular prüfen und sich so schnell wie möglich bei Ihnen melden.',
            franchiseSubject: 'Franchise-Antrag Erhalten - HW Move',
            franchiseBody: 'Wir haben Ihren Franchise-Antrag erhalten. Ihr Antrag wird von unserer Abteilung geprüft und wir werden uns so schnell wie möglich bei Ihnen melden.',
            reservationSubject: (no) => `Buchungsbestätigung - ${no}`,
            greeting: (name) => `Sehr geehrte(r) ${name},`,
            reservationIntro: 'Ihre Reservierung ist erfolgreich eingegangen. Nachfolgend finden Sie Ihre Reservierungsdetails.',
            labels: {
                reservationNumber: 'Reservierungs-Nr:',
                car: 'Auto:',
                pickup: 'Abholung:',
                dropoff: 'Rückgabe:',
                location: 'Standort:',
                totalPrice: 'Gesamtpreis:',
                paymentAmount: 'Zu zahlender Betrag:',
                footer: 'Vielen Dank, dass Sie sich für uns entschieden haben.',
                team: 'HW Move Team'
            }
        },
        en: {
            contactSubject: 'Message Received - HW Move',
            contactBody: 'We have received your message. Our team will review your contact form and get back to you as soon as possible.',
            franchiseSubject: 'Franchise Application Received - HW Move',
            franchiseBody: 'We have received your franchise application. Your application will be reviewed by our department and we will contact you as soon as possible.',
            reservationSubject: (no) => `Reservation Confirmation - ${no}`,
            greeting: (name) => `Dear ${name},`,
            reservationIntro: 'Your reservation has been successfully received. You can find your reservation details below.',
            labels: {
                reservationNumber: 'Reservation No:',
                car: 'Car:',
                pickup: 'Pick-up:',
                dropoff: 'Drop-off:',
                location: 'Location:',
                totalPrice: 'Total Price:',
                paymentAmount: 'Amount to Pay:',
                footer: 'Thank you for choosing us.',
                team: 'HW Move Team'
            }
        },
        es: {
            contactSubject: 'Mensaje Recibido - HW Move',
            contactBody: 'Hemos recibido su mensaje. Nuestro equipo revisará su formulario de contacto y se pondrá en contacto con usted lo antes posible.',
            franchiseSubject: 'Solicitud de Franquicia Recibida - HW Move',
            franchiseBody: 'Hemos recibido su solicitud de franquicia. Su solicitud será evaluada por nuestro departamento y nos pondremos en contacto con usted lo antes posible.',
            reservationSubject: (no) => `Confirmación de Reserva - ${no}`,
            greeting: (name) => `Estimado/a ${name},`,
            reservationIntro: 'Su reserva se ha recibido correctamente. A continuación encontrará los detalles de su reserva.',
            labels: {
                reservationNumber: 'N.º de Reserva:',
                car: 'Vehículo:',
                pickup: 'Recogida:',
                dropoff: 'Devolución:',
                location: 'Ubicación:',
                totalPrice: 'Precio Total:',
                paymentAmount: 'Importe a Pagar:',
                footer: 'Gracias por elegirnos.',
                team: 'Equipo de HW Move'
            }
        },
        fr: {
            contactSubject: 'Message Reçu - HW Move',
            contactBody: 'Nous avons bien reçu votre message. Notre équipe examinera votre formulaire de contact et vous répondra dans les plus brefs délais.',
            franchiseSubject: 'Demande de Franchise Reçue - HW Move',
            franchiseBody: 'Nous avons bien reçu votre demande de franchise. Votre candidature sera examinée par notre service et nous vous contacterons dans les plus brefs délais.',
            reservationSubject: (no) => `Confirmation de Réservation - ${no}`,
            greeting: (name) => `Cher/Chère ${name},`,
            reservationIntro: 'Votre réservation a bien été enregistrée. Vous trouverez ci-dessous les détails de votre réservation.',
            labels: {
                reservationNumber: 'N° de Réservation :',
                car: 'Véhicule :',
                pickup: 'Prise en charge :',
                dropoff: 'Restitution :',
                location: 'Lieu :',
                totalPrice: 'Prix Total :',
                paymentAmount: 'Montant à Payer :',
                footer: 'Merci de nous avoir choisis.',
                team: 'L’équipe HW Move'
            }
        },
        it: {
            contactSubject: 'Messaggio Ricevuto - HW Move',
            contactBody: 'Abbiamo ricevuto il tuo messaggio. Il nostro team esaminerà il modulo di contatto e ti risponderà il prima possibile.',
            franchiseSubject: 'Richiesta di Affiliazione Ricevuta - HW Move',
            franchiseBody: 'Abbiamo ricevuto la tua richiesta di affiliazione. La tua candidatura sarà valutata dal nostro reparto e ti contatteremo il prima possibile.',
            reservationSubject: (no) => `Conferma di Prenotazione - ${no}`,
            greeting: (name) => `Gentile ${name},`,
            reservationIntro: 'La tua prenotazione è stata ricevuta con successo. Di seguito trovi i dettagli della prenotazione.',
            labels: {
                reservationNumber: 'N. Prenotazione:',
                car: 'Veicolo:',
                pickup: 'Ritiro:',
                dropoff: 'Riconsegna:',
                location: 'Località:',
                totalPrice: 'Prezzo Totale:',
                paymentAmount: 'Importo da Pagare:',
                footer: 'Grazie per averci scelto.',
                team: 'Il Team di HW Move'
            }
        },
        nl: {
            contactSubject: 'Bericht Ontvangen - HW Move',
            contactBody: 'Wij hebben uw bericht ontvangen. Ons team zal uw contactformulier bekijken en zo snel mogelijk contact met u opnemen.',
            franchiseSubject: 'Franchiseaanvraag Ontvangen - HW Move',
            franchiseBody: 'Wij hebben uw franchiseaanvraag ontvangen. Uw aanvraag wordt door onze afdeling beoordeeld en wij nemen zo snel mogelijk contact met u op.',
            reservationSubject: (no) => `Reserveringsbevestiging - ${no}`,
            greeting: (name) => `Beste ${name},`,
            reservationIntro: 'Uw reservering is succesvol ontvangen. Hieronder vindt u uw reserveringsgegevens.',
            labels: {
                reservationNumber: 'Reserveringsnr.:',
                car: 'Auto:',
                pickup: 'Ophalen:',
                dropoff: 'Inleveren:',
                location: 'Locatie:',
                totalPrice: 'Totaalprijs:',
                paymentAmount: 'Te Betalen Bedrag:',
                footer: 'Bedankt dat u voor ons heeft gekozen.',
                team: 'HW Move Team'
            }
        },
        pt: {
            contactSubject: 'Mensagem Recebida - HW Move',
            contactBody: 'Recebemos a sua mensagem. A nossa equipa irá analisar o seu formulário de contacto e entrará em contacto consigo o mais brevemente possível.',
            franchiseSubject: 'Candidatura de Franchising Recebida - HW Move',
            franchiseBody: 'Recebemos a sua candidatura de franchising. A sua candidatura será analisada pelo nosso departamento e entraremos em contacto consigo o mais brevemente possível.',
            reservationSubject: (no) => `Confirmação de Reserva - ${no}`,
            greeting: (name) => `Caro(a) ${name},`,
            reservationIntro: 'A sua reserva foi recebida com sucesso. Abaixo pode encontrar os detalhes da sua reserva.',
            labels: {
                reservationNumber: 'N.º da Reserva:',
                car: 'Viatura:',
                pickup: 'Levantamento:',
                dropoff: 'Devolução:',
                location: 'Localização:',
                totalPrice: 'Preço Total:',
                paymentAmount: 'Valor a Pagar:',
                footer: 'Obrigado por nos escolher.',
                team: 'Equipa HW Move'
            }
        },
        pl: {
            contactSubject: 'Wiadomość Otrzymana - HW Move',
            contactBody: 'Otrzymaliśmy Twoją wiadomość. Nasz zespół zapozna się z formularzem kontaktowym i skontaktuje się z Tobą najszybciej jak to możliwe.',
            franchiseSubject: 'Wniosek Franczyzowy Otrzymany - HW Move',
            franchiseBody: 'Otrzymaliśmy Twój wniosek franczyzowy. Zostanie on rozpatrzony przez nasz dział, a my skontaktujemy się z Tobą najszybciej jak to możliwe.',
            reservationSubject: (no) => `Potwierdzenie Rezerwacji - ${no}`,
            greeting: (name) => `Szanowny/a ${name},`,
            reservationIntro: 'Twoja rezerwacja została pomyślnie przyjęta. Poniżej znajdują się szczegóły rezerwacji.',
            labels: {
                reservationNumber: 'Nr Rezerwacji:',
                car: 'Samochód:',
                pickup: 'Odbiór:',
                dropoff: 'Zwrot:',
                location: 'Lokalizacja:',
                totalPrice: 'Cena Całkowita:',
                paymentAmount: 'Kwota do Zapłaty:',
                footer: 'Dziękujemy za wybranie naszych usług.',
                team: 'Zespół HW Move'
            }
        },
        ar: {
            contactSubject: 'تم استلام رسالتك - HW Move',
            contactBody: 'لقد تلقينا رسالتك. سيقوم فريقنا بمراجعة نموذج الاتصال الخاص بك والرد عليك في أقرب وقت ممكن.',
            franchiseSubject: 'تم استلام طلب الامتياز التجاري - HW Move',
            franchiseBody: 'لقد تلقينا طلب الامتياز التجاري الخاص بك. سيتم مراجعة طلبك من قبل القسم المختص وسنتواصل معك في أقرب وقت ممكن.',
            reservationSubject: (no) => `تأكيد الحجز - ${no}`,
            greeting: (name) => `عزيزي/عزيزتي ${name}،`,
            reservationIntro: 'تم استلام حجزك بنجاح. يمكنك الاطلاع على تفاصيل الحجز أدناه.',
            labels: {
                reservationNumber: 'رقم الحجز:',
                car: 'السيارة:',
                pickup: 'الاستلام:',
                dropoff: 'التسليم:',
                location: 'الموقع:',
                totalPrice: 'السعر الإجمالي:',
                paymentAmount: 'المبلغ المطلوب دفعه:',
                footer: 'شكراً لاختياركم لنا.',
                team: 'فريق HW Move'
            }
        },
        ru: {
            contactSubject: 'Сообщение получено - HW Move',
            contactBody: 'Мы получили ваше сообщение. Наша команда рассмотрит вашу заявку и свяжется с вами в ближайшее время.',
            franchiseSubject: 'Заявка на франшизу получена - HW Move',
            franchiseBody: 'Мы получили вашу заявку на франшизу. Она будет рассмотрена нашим отделом, и мы свяжемся с вами в ближайшее время.',
            reservationSubject: (no) => `Подтверждение бронирования - ${no}`,
            greeting: (name) => `Уважаемый(ая) ${name},`,
            reservationIntro: 'Ваше бронирование успешно принято. Ниже приведены детали вашего бронирования.',
            labels: {
                reservationNumber: 'Номер бронирования:',
                car: 'Автомобиль:',
                pickup: 'Получение:',
                dropoff: 'Возврат:',
                location: 'Местоположение:',
                totalPrice: 'Общая стоимость:',
                paymentAmount: 'Сумма к оплате:',
                footer: 'Спасибо, что выбрали нас.',
                team: 'Команда HW Move'
            }
        },
        zh: {
            contactSubject: '已收到您的留言 - HW Move',
            contactBody: '我们已收到您的留言。我们的团队将审阅您的联系表单，并尽快与您联系。',
            franchiseSubject: '已收到您的加盟申请 - HW Move',
            franchiseBody: '我们已收到您的加盟申请。相关部门将对您的申请进行审核，并尽快与您联系。',
            reservationSubject: (no) => `预订确认 - ${no}`,
            greeting: (name) => `尊敬的 ${name}，`,
            reservationIntro: '您的预订已成功提交。您可以在下方查看预订详情。',
            labels: {
                reservationNumber: '预订编号：',
                car: '车辆：',
                pickup: '取车：',
                dropoff: '还车：',
                location: '地点：',
                totalPrice: '总价：',
                paymentAmount: '应付金额：',
                footer: '感谢您选择我们。',
                team: 'HW Move 团队'
            }
        },
        ko: {
            contactSubject: '메시지가 접수되었습니다 - HW Move',
            contactBody: '고객님의 메시지가 접수되었습니다. 담당 팀에서 문의 내용을 검토한 후 최대한 빨리 답변드리겠습니다.',
            franchiseSubject: '가맹 신청이 접수되었습니다 - HW Move',
            franchiseBody: '고객님의 가맹 신청이 접수되었습니다. 담당 부서에서 검토 후 최대한 빨리 연락드리겠습니다.',
            reservationSubject: (no) => `예약 확인 - ${no}`,
            greeting: (name) => `${name} 고객님께,`,
            reservationIntro: '예약이 성공적으로 접수되었습니다. 아래에서 예약 상세 내역을 확인하실 수 있습니다.',
            labels: {
                reservationNumber: '예약 번호:',
                car: '차량:',
                pickup: '인수:',
                dropoff: '반납:',
                location: '위치:',
                totalPrice: '총 요금:',
                paymentAmount: '결제 금액:',
                footer: '저희를 이용해 주셔서 감사합니다.',
                team: 'HW Move 팀'
            }
        },
        th: {
            contactSubject: 'ได้รับข้อความของคุณแล้ว - HW Move',
            contactBody: 'เราได้รับข้อความของคุณแล้ว ทีมงานของเราจะตรวจสอบแบบฟอร์มติดต่อของคุณและติดต่อกลับโดยเร็วที่สุด',
            franchiseSubject: 'ได้รับใบสมัครแฟรนไชส์แล้ว - HW Move',
            franchiseBody: 'เราได้รับใบสมัครแฟรนไชส์ของคุณแล้ว ใบสมัครของคุณจะได้รับการพิจารณาโดยแผนกที่เกี่ยวข้องและเราจะติดต่อกลับโดยเร็วที่สุด',
            reservationSubject: (no) => `ยืนยันการจอง - ${no}`,
            greeting: (name) => `เรียน คุณ ${name},`,
            reservationIntro: 'การจองของคุณได้รับเรียบร้อยแล้ว คุณสามารถดูรายละเอียดการจองได้ด้านล่าง',
            labels: {
                reservationNumber: 'หมายเลขการจอง:',
                car: 'รถยนต์:',
                pickup: 'รับรถ:',
                dropoff: 'คืนรถ:',
                location: 'สถานที่:',
                totalPrice: 'ราคารวม:',
                paymentAmount: 'ยอดที่ต้องชำระ:',
                footer: 'ขอบคุณที่เลือกใช้บริการของเรา',
                team: 'ทีมงาน HW Move'
            }
        }
    };

    return texts[language] || texts.en;
};

const getAutoReplyContent = (language, type, name) => {
    const t = getTexts(language);

    let subject, body;
    if (type === 'CONTACT') {
        subject = t.contactSubject;
        body = t.contactBody;
    } else if (type === 'FRANCHISE') {
        subject = t.franchiseSubject;
        body = t.franchiseBody;
    } else {
        return null;
    }

    const title = t.greeting(escapeHtml(name));
    const footer = t.labels.team;

    return {
        subject,
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
                <div style="text-align: center; margin-bottom: 20px;">
                    <div style="font-family: Arial, sans-serif; font-size: 26px; font-weight: 800; font-style: italic; letter-spacing: 0.5px; color: #070B17;">HW <span style="color: #2F5BFF;">MOVE</span></div>
                </div>
                <p style="font-size: 16px; color: #333;">${title}</p>
                <p style="font-size: 16px; color: #555; line-height: 1.6;">${body}</p>
                <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
                <p style="font-size: 14px; color: #999;">${footer}</p>
            </div>
        `
    };
};

const sendAutoReply = async (email, language, type, name) => {
    if (!transporter) return;

    const content = getAutoReplyContent(language, type, name);
    if (!content) return;

    try {
        await transporter.sendMail({
            from: FROM_ADDRESS,
            replyTo: REPLY_TO_ADDRESS,
            to: email,
            subject: content.subject,
            html: content.html
        });
        console.log(`✅ Auto-reply sent to ${email} (${language})`);
    } catch (error) {
        console.error('❌ Auto-reply error:', error);
        // Don't throw error to avoid failing the main request
    }
};

/**
 * Send Contact Form Email
 * @param {Object} data - { name, email, subject, message, language }
 */
const sendContactEmail = async (data) => {
    const { name, email, subject, message, language } = data;

    if (!transporter) {
        console.log('📨 [MOCK MAIL] Contact Form:', data);
        return { success: true, mock: true };
    }

    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safeSubject = escapeHtml(subject);
    const safeMessage = escapeHtml(message).replace(/\n/g, '<br>');

    const mailOptions = {
        from: FROM_ADDRESS,
        to: TEAM_ADDRESS,
        replyTo: email,
        subject: `[Contact Form] ${subject} - ${name}`,
        html: `
      <h2>New Contact Message</h2>
      <p><strong>Sender:</strong> ${safeName} (${safeEmail})</p>
      <p><strong>Subject:</strong> ${safeSubject}</p>
      <hr />
      <h3>Message:</h3>
      <p>${safeMessage}</p>
      <hr />
      <p><small>This message was sent from the HW Move website contact form.</small></p>
    `,
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        console.log('✅ Mail sent:', info.messageId);

        // Send auto-reply
        await sendAutoReply(email, language, 'CONTACT', name);

        return { success: true, messageId: info.messageId };
    } catch (error) {
        console.error('❌ Mail sending error:', error);
        throw error;
    }
};

/**
 * Send Franchise Application Email
 * @param {Object} data - { fullName, email, companyName, location, fleetSize, language }
 */
const sendFranchiseEmail = async (data) => {
    const { fullName, email, companyName, location, fleetSize, language } = data;

    if (!transporter) {
        console.log('📨 [MOCK MAIL] Franchise Application:', data);
        return { success: true, mock: true };
    }

    const safeFullName = escapeHtml(fullName);
    const safeEmail = escapeHtml(email);
    const safeCompany = escapeHtml(companyName);
    const safeLocation = escapeHtml(location);
    const safeFleet = escapeHtml(fleetSize);

    const mailOptions = {
        from: FROM_ADDRESS,
        to: TEAM_ADDRESS,
        replyTo: email,
        subject: `[Franchise Application] ${companyName} - ${fullName}`,
        html: `
      <h2>New Franchise Application</h2>
      <p><strong>Full Name:</strong> ${safeFullName}</p>
      <p><strong>Email:</strong> ${safeEmail}</p>
      <p><strong>Company Name:</strong> ${safeCompany}</p>
      <p><strong>Location:</strong> ${safeLocation}</p>
      <p><strong>Fleet Size:</strong> ${safeFleet}</p>
      <hr />
      <p><small>This message was sent from the HW Move website franchise form.</small></p>
    `,
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        console.log('✅ Franchise mail sent:', info.messageId);

        // Send auto-reply
        await sendAutoReply(email, language, 'FRANCHISE', fullName);

        return { success: true, messageId: info.messageId };
    } catch (error) {
        console.error('❌ Mail sending error:', error);
        throw error;
    }
};

/**
 * Send Reservation Confirmation Email
 * @param {Object} data - Reservation data
 */
const sendReservationEmail = async (data) => {
    const {
        reservationNumber, reservationId, car, user, pickupDate, dropoffDate,
        pickupLocation, dropoffLocation, totalPrice, currency,
        language, paymentAmount, pickupTime, dropoffTime
    } = data;

    const rezNo = reservationId || reservationNumber || 'HW MOVE-REZ';

    if (!transporter) {
        console.log(`📨 [MOCK MAIL] Reservation ${rezNo}`);
        return { success: true, mock: true };
    }

    const t = getTexts(language);
    const currencySymbol = { TRY: '₺', USD: '$', GBP: '£' }[String(currency || '').toUpperCase()] || '€';
    const money = (n) => (Number.isFinite(Number(n)) ? Number(n).toFixed(2) : '-');
    const e = escapeHtml;
    const langCode = (language || 'en').split('-')[0].toLowerCase();

    // Format dates
    const localeByLang = {
        tr: 'tr-TR',
        de: 'de-DE',
        en: 'en-US',
        es: 'es-ES',
        fr: 'fr-FR',
        it: 'it-IT',
        nl: 'nl-NL',
        pt: 'pt-PT',
        pl: 'pl-PL',
        ar: 'ar-SA',
        ru: 'ru-RU',
        zh: 'zh-CN',
        ko: 'ko-KR',
        th: 'th-TH'
    };
    const formatDate = (date, time) => {
        const d = new Date(`${date}T00:00:00Z`);
        if (isNaN(d)) return '';
        const day = d.toLocaleDateString(localeByLang[langCode] || 'en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
        return /^\d{2}:\d{2}$/.test(time || '') ? `${day} ${time}` : day;
    };

    const subject = t.reservationSubject(rezNo);
    const title = t.greeting(e(`${user?.firstName || ''} ${user?.lastName || ''}`.trim()) || 'Müşterimiz');
    const htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
            <div style="text-align: center; margin-bottom: 20px;">
                <div style="font-family: Arial, sans-serif; font-size: 26px; font-weight: 800; font-style: italic; letter-spacing: 0.5px; color: #070B17;">HW <span style="color: #2F5BFF;">MOVE</span></div>
            </div>
            
            <p style="font-size: 16px; color: #333;">${title}</p>
            <p style="font-size: 16px; color: #555; line-height: 1.6;">${t.reservationIntro}</p>
            
            <div style="background-color: #f9fafb; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <h3 style="margin-top: 0; color: #333; border-bottom: 1px solid #eee; padding-bottom: 10px;">${e(subject)}</h3>
                
                <table style="width: 100%; border-collapse: collapse;">
                    <tr>
                        <td style="padding: 8px 0; color: #666;"><strong>${t.labels.reservationNumber}</strong></td>
                        <td style="padding: 8px 0; text-align: right;">${e(rezNo)}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 0; color: #666;"><strong>${t.labels.car}</strong></td>
                        <td style="padding: 8px 0; text-align: right;">${car ? e(`${car.brand || ''} ${car.model || ''}`.trim()) : 'Selected Car'}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 0; color: #666;"><strong>${t.labels.pickup}</strong></td>
                        <td style="padding: 8px 0; text-align: right;">
                            ${e(formatDate(pickupDate, pickupTime))}<br>
                            <small>${e(pickupLocation?.name || '')} ${e(pickupLocation?.city || '')} ${e(pickupLocation?.address || '')}</small>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 0; color: #666;"><strong>${t.labels.dropoff}</strong></td>
                        <td style="padding: 8px 0; text-align: right;">
                            ${e(formatDate(dropoffDate, dropoffTime))}<br>
                            <small>${e(dropoffLocation?.name || '')} ${e(dropoffLocation?.city || '')} ${e(dropoffLocation?.address || '')}</small>
                        </td>
                    </tr>
                    <tr style="border-top: 1px solid #eee;">
                        <td style="padding: 12px 0; color: #333; font-size: 18px;"><strong>${t.labels.totalPrice}</strong></td>
                        <td style="padding: 12px 0; text-align: right; font-size: 18px; color: #2F5BFF;"><strong>${currencySymbol}${money(totalPrice)}</strong></td>
                    </tr>
                     <tr>
                        <td style="padding: 5px 0; color: #666;"><strong>${t.labels.paymentAmount}</strong></td>
                        <td style="padding: 5px 0; text-align: right;">${currencySymbol}${money(paymentAmount)}</td>
                    </tr>
                </table>
            </div>

            <p style="text-align: center; margin-top: 30px; font-size: 14px; color: #666;">
                ${t.labels.footer}<br>
                <strong>${t.labels.team}</strong>
            </p>
            
            <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
            <p style="font-size: 12px; color: #999; text-align: center;">
                <a href="https://hwmove.com" style="color: #666; text-decoration: none;">www.hwmove.com</a>
            </p>
        </div>
    `;

    try {
        // Send to User
        if (user && user.email) {
            await transporter.sendMail({
                from: FROM_ADDRESS,
                replyTo: REPLY_TO_ADDRESS,
                to: user.email,
                subject: subject,
                html: htmlContent
            });
            console.log(`✅ Reservation email sent to user: ${user.email}`);
        }

        // Send to Admin
        const adminEmail = TEAM_ADDRESS;
        await transporter.sendMail({
            from: FROM_ADDRESS,
            to: adminEmail,
            subject: `[New Reservation] ${rezNo} - ${user?.firstName || ''} ${user?.lastName || ''}`,
            html: htmlContent
        });
        console.log(`✅ Reservation notification sent to admin: ${adminEmail}`);

        return { success: true };
    } catch (error) {
        console.error('❌ Reservation email error:', error);
        // Don't throw, just log
        return { success: false, error: error.message };
    }
};

module.exports = {
    sendContactEmail,
    sendFranchiseEmail,
    sendReservationEmail,
    sendReservationConfirmationEmail: sendReservationEmail
};
