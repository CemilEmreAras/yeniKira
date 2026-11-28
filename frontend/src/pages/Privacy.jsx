import { useTranslation } from 'react-i18next'
import SEO from '../components/SEO'
import LegalLayout from '../components/LegalLayout'

function Privacy() {
  const { t } = useTranslation()

  return (
    <>
      <SEO
        title={t('seo.privacy.title')}
        description={t('seo.privacy.description')}
        keywords={t('seo.privacy.keywords')}
      />
      <LegalLayout title={t('privacyPage.title')}>

            <section>
              <h2>{t('privacyPage.introTitle')}</h2>
              <p>
                {t('privacyPage.introText1')}
              </p>
              <p>
                {t('privacyPage.introText2')}
              </p>
            </section>

            <section>
              <h2>{t('privacyPage.controllerTitle')}</h2>
              <p>
                {t('privacyPage.controllerText1')}
              </p>
            </section>

            <section>
              <h2>{t('privacyPage.collectTitle')}</h2>
              <p>{t('privacyPage.collectText1')}</p>
              <ul>
                <li>{t('privacyPage.collectList1')}</li>
                <li>{t('privacyPage.collectList2')}</li>
                <li>{t('privacyPage.collectList3')}</li>
                <li>{t('privacyPage.collectList4')}</li>
                <li>{t('privacyPage.collectList5')}</li>
              </ul>
              <p>
                {t('privacyPage.collectText2')}
              </p>
            </section>

            <section>
              <h2>{t('privacyPage.purposeTitle')}</h2>
              <p>{t('privacyPage.purposeText1')}</p>
              <ul>
                <li>{t('privacyPage.purposeList1')}</li>
                <li>{t('privacyPage.purposeList2')}</li>
                <li>{t('privacyPage.purposeList3')}</li>
                <li>{t('privacyPage.purposeList4')}</li>
                <li>{t('privacyPage.purposeList5')}</li>
                <li>{t('privacyPage.purposeList6')}</li>
              </ul>
            </section>

            <section>
              <h2>{t('privacyPage.basisTitle')}</h2>
              <p>{t('privacyPage.basisText1')}</p>
              <ul>
                <li>{t('privacyPage.basisList1')}</li>
                <li>{t('privacyPage.basisList2')}</li>
                <li>{t('privacyPage.basisList3')}</li>
                <li>{t('privacyPage.basisList4')}</li>
              </ul>
            </section>

            <section>
              <h2>{t('privacyPage.sharingTitle')}</h2>
              <p>{t('privacyPage.sharingText1')}</p>
              <ul>
                <li>{t('privacyPage.sharingList1')}</li>
                <li>{t('privacyPage.sharingList2')}</li>
                <li>{t('privacyPage.sharingList3')}</li>
                <li>{t('privacyPage.sharingList4')}</li>
              </ul>
              <p>
                {t('privacyPage.sharingText2')}
              </p>
              <p>
                {t('privacyPage.sharingText3')}
              </p>
            </section>

            <section>
              <h2>{t('privacyPage.retentionTitle')}</h2>
              <p>
                {t('privacyPage.retentionText1')}
              </p>
            </section>

            <section>
              <h2>{t('privacyPage.rightsTitle')}</h2>
              <p>{t('privacyPage.rightsText1')}</p>
              <ul>
                <li>{t('privacyPage.rightsList1')}</li>
                <li>{t('privacyPage.rightsList2')}</li>
                <li>{t('privacyPage.rightsList3')}</li>
                <li>{t('privacyPage.rightsList4')}</li>
                <li>{t('privacyPage.rightsList5')}</li>
              </ul>
              <p>
                {t('privacyPage.rightsText2')}
              </p>
            </section>

            <section>
              <h2>{t('privacyPage.cookiesTitle')}</h2>
              <p>
                {t('privacyPage.cookiesText1')}
              </p>
              <p>
                {t('privacyPage.cookiesText2')}
              </p>
            </section>

            <section>
              <h2>{t('privacyPage.securityTitle')}</h2>
              <p>
                {t('privacyPage.securityText1')}
              </p>
            </section>

            <section>
              <h2>{t('privacyPage.thirdPartyTitle')}</h2>
              <p>
                {t('privacyPage.thirdPartyText1')}
              </p>
            </section>

            <section>
              <h2>{t('privacyPage.changesTitle')}</h2>
              <p>
                {t('privacyPage.changesText1')}
              </p>
            </section>

            <section>
              <h2>{t('privacyPage.contactTitle')}</h2>
              <p>
                {t('privacyPage.contactText1')}
              </p>
              <p><a href="mailto:info@hwrental.com">info@hwrental.com</a></p>
            </section>
      </LegalLayout>
    </>
  )
}

export default Privacy
