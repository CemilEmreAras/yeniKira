import { useTranslation } from 'react-i18next'
import SEO from '../components/SEO'
import LegalLayout from '../components/LegalLayout'

function DeliveryReturnPolicy() {
    const { t } = useTranslation()

    return (
        <>
            <SEO
                title={t('deliveryReturnPolicy.title')}
                description={t('deliveryReturnPolicy.deliveryPolicy1')}
            />
            <LegalLayout title={t('deliveryReturnPolicy.title')}>

                        <section>
                            <h2>{t('deliveryReturnPolicy.deliveryPolicyTitle')}</h2>
                            <ul>
                                <li>{t('deliveryReturnPolicy.deliveryPolicy1')}</li>
                                <li>{t('deliveryReturnPolicy.deliveryPolicy2')}</li>
                                <li>{t('deliveryReturnPolicy.deliveryPolicy3')}</li>
                                <li>{t('deliveryReturnPolicy.deliveryPolicy4')}</li>
                            </ul>
                        </section>

                        <section>
                            <h2>{t('deliveryReturnPolicy.returnPolicyTitle')}</h2>
                            <ul>
                                <li>{t('deliveryReturnPolicy.returnPolicy1')}</li>
                                <li>{t('deliveryReturnPolicy.returnPolicy2')}</li>
                                <li>{t('deliveryReturnPolicy.returnPolicy3')}</li>
                                <li>{t('deliveryReturnPolicy.returnPolicy4')}</li>
                                <li>{t('deliveryReturnPolicy.returnPolicy5')}</li>
                            </ul>
                        </section>

                        <section>
                            <h2>{t('deliveryReturnPolicy.cancellationTitle')}</h2>
                            <ul>
                                <li>{t('deliveryReturnPolicy.cancellation1')}</li>
                                <li>{t('deliveryReturnPolicy.cancellation2')}</li>
                                <li>{t('deliveryReturnPolicy.cancellation3')}</li>
                            </ul>
                        </section>
      </LegalLayout>
    </>
    )
}

export default DeliveryReturnPolicy
